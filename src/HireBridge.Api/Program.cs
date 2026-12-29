using System.Text.Json.Serialization;
using FluentValidation;
using HireBridge.Api.Endpoints;
using HireBridge.Api.Middlewares;
using HireBridge.Application.Admin.Abstractions;
using HireBridge.Application.Ai.Abstractions;
using HireBridge.Application.Ai.Common;
using HireBridge.Application.Analytics.Abstractions;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Billing.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Common.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Identity.Commands.RegisterCandidate;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Lgpd.Abstractions;
using HireBridge.Application.Matching.Abstractions;
using HireBridge.Application.Notify.Abstractions;
using HireBridge.Application.Resumes.Common;
using HireBridge.Infrastructure.Admin;
using HireBridge.Infrastructure.Ai;
using HireBridge.Infrastructure.Analytics;
using HireBridge.Infrastructure.Billing;
using HireBridge.Infrastructure.Companies;
using HireBridge.Infrastructure.Configuration;
using HireBridge.Infrastructure.Documents;
using HireBridge.Infrastructure.Identity;
using HireBridge.Infrastructure.Lgpd;
using HireBridge.Infrastructure.Notify;
using HireBridge.Infrastructure.Persistence;
using HireBridge.Infrastructure.Persistence.Interceptors;
using HireBridge.Infrastructure.Persistence.Repositories;
using HireBridge.Infrastructure.Search;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Scalar.AspNetCore;
using Serilog;
using IEmailSender = HireBridge.Application.Notify.Abstractions.IEmailSender;
using ResendEmailSender = HireBridge.Infrastructure.Notify.ResendEmailSender;

DotEnvLoader.Load();

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((ctx, cfg) => cfg
    .ReadFrom.Configuration(ctx.Configuration)
    .WriteTo.Console());

// Tenant context (scoped)
builder.Services.AddScoped<ITenantContextAccessor, TenantContextAccessor>();
builder.Services.AddScoped<TenantSessionInterceptor>();

// DbContext (PostgreSQL 17) + interceptor de sessão para RLS
builder.Services.AddDbContext<HireBridgeDbContext>((sp, opt) =>
{
    opt.UseNpgsql(
        builder.Configuration.GetConnectionString("Default"),
        npgsql => npgsql.UseVector());
    opt.AddInterceptors(sp.GetRequiredService<TenantSessionInterceptor>());
});

// Options
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));
builder.Services.Configure<SecurityOptions>(builder.Configuration.GetSection(SecurityOptions.SectionName));

// MediatR
builder.Services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssembly(typeof(RegisterCandidateCommand).Assembly);
    cfg.AddOpenBehavior(typeof(ValidationBehavior<,>));
});

// FluentValidation
builder.Services.AddValidatorsFromAssembly(typeof(RegisterCandidateValidator).Assembly);

// Repositórios e serviços
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<ISessionRepository, SessionRepository>();
builder.Services.AddScoped<IEmailTokenRepository, EmailTokenRepository>();
builder.Services.AddScoped<IConsentRepository, ConsentRepository>();
builder.Services.AddScoped<ILoginAttemptRepository, LoginAttemptRepository>();

builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddSingleton<ITotpService, TotpService>();
builder.Services.AddSingleton<ISecretProtector, SecretProtector>();
builder.Services.AddSingleton<IRefreshTokenService, RefreshTokenServiceAdapter>();
builder.Services.AddSingleton<IAccessTokenService, AccessTokenServiceAdapter>();
builder.Services.AddSingleton<HireBridge.Application.Identity.Abstractions.IEmailSender, EmailSenderStub>();
builder.Services.AddHttpClient<IEmailSender, ResendEmailSender>();

// Repositórios de Company
builder.Services.AddScoped<ICompanyRepository, CompanyRepository>();
builder.Services.AddScoped<ICompanyAddressRepository, CompanyAddressRepository>();
builder.Services.AddScoped<ICompanyMembershipRepository, CompanyMembershipRepository>();
builder.Services.AddScoped<ICompanyInvitationRepository, CompanyInvitationRepository>();

// Repositórios de Job
builder.Services.AddScoped<IJobRepository, JobRepository>();
builder.Services.AddScoped<ISkillRepository, SkillRepository>();

// Repositórios de Content
builder.Services.AddScoped<ICompanyPageRepository, CompanyPageRepository>();
builder.Services.AddScoped<ICandidatePageRepository, CandidatePageRepository>();

// Repositórios de Candidate
builder.Services.AddScoped<ICandidateProfileRepository, CandidateProfileRepository>();
builder.Services.AddScoped<ICandidateExperienceRepository, CandidateExperienceRepository>();
builder.Services.AddScoped<ICandidateEducationRepository, CandidateEducationRepository>();
builder.Services.AddScoped<ICandidateSkillRepository, CandidateSkillRepository>();
builder.Services.AddScoped<ICandidateLanguageRepository, CandidateLanguageRepository>();
builder.Services.AddScoped<ICandidateCertificationRepository, CandidateCertificationRepository>();
builder.Services.AddScoped<ICandidateProjectRepository, CandidateProjectRepository>();
builder.Services.AddScoped<ICandidatePreferenceRepository, CandidatePreferenceRepository>();
builder.Services.AddScoped<ICandidateDocumentRepository, CandidateDocumentRepository>();
builder.Services.AddScoped<ICandidateResumeRepository, CandidateResumeRepository>();

// Repositórios de Application
builder.Services.AddScoped<IApplicationRepository, ApplicationRepository>();
builder.Services.AddScoped<ITalentPoolRepository, TalentPoolRepository>();

// Repositórios de Interview
builder.Services.AddScoped<IInterviewRepository, InterviewRepository>();
builder.Services.AddScoped<IOfferRepository, OfferRepository>();

// Repositórios de Search
builder.Services.AddScoped<ISearchRepository, SearchRepository>();
builder.Services.AddHttpClient<IEmbeddingService, OpenAiEmbeddingService>();

// Repositórios de Ai
builder.Services.AddScoped<IAiRunRepository, AiRunRepository>();
builder.Services.AddScoped<IAiArtifactRepository, AiArtifactRepository>();
builder.Services.AddScoped<IAiUsageCounterRepository, AiUsageCounterRepository>();
builder.Services.AddScoped<IQuotaService, QuotaService>();
builder.Services.AddScoped<IAiOrchestrator, AiOrchestrator>();

builder.Services.AddHttpClient<OpenAiProvider>();
builder.Services.AddHttpClient<GroqProvider>();
builder.Services.AddHttpClient<OllamaProvider>();
builder.Services.AddScoped<ILlmProviderRouter, ProviderRouter>();

// Repositórios de Analytics
builder.Services.AddScoped<IAnalyticsRepository, AnalyticsRepository>();

// Repositórios de Billing
builder.Services.AddScoped<IPlanRepository, PlanRepository>();
builder.Services.AddScoped<ISubscriptionRepository, SubscriptionRepository>();
builder.Services.AddScoped<IInvoiceRepository, InvoiceRepository>();
builder.Services.AddScoped<IPaymentEventRepository, PaymentEventRepository>();
builder.Services.AddScoped<ICreditLedgerRepository, CreditLedgerRepository>();
builder.Services.AddHttpClient<IPaymentGateway, AsaasPaymentGateway>();

// Repositórios de Admin
builder.Services.AddScoped<IFeatureFlagRepository, FeatureFlagRepository>();
builder.Services.AddScoped<IModerationCaseRepository, ModerationCaseRepository>();
builder.Services.AddScoped<ILgpdRequestRepository, LgpdRequestRepository>();
builder.Services.AddScoped<IAuditLogRepository, AuditLogRepository>();

// Repositórios de Notify
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<INotificationPreferenceRepository, NotificationPreferenceRepository>();
builder.Services.AddScoped<IEmailLogRepository, EmailLogRepository>();

// Serviços de Notify
builder.Services.AddScoped<INotificationService, NotificationService>();

// Serviços de Admin
builder.Services.AddScoped<IAuditService, AuditService>();

// Serviços de Analytics (eventos)
builder.Services.AddScoped<IAnalyticsEventService, AnalyticsEventService>();

// Serviços de Resume
builder.Services.AddScoped<IResumeBuilder, ResumeBuilder>();
builder.Services.AddScoped<IResumeDocumentGenerator, ResumeDocumentGenerator>();

// Serviços de Company
builder.Services.AddScoped<IMembershipService, MembershipService>();
builder.Services.AddScoped<ICompanyDirectory, CompanyDirectory>();

// Serviços de Lgpd
builder.Services.AddScoped<IDataExportService, DataExportService>();
builder.Services.AddScoped<IDataDeletionService, DataDeletionService>();

// HTTP clients (CEP, geocoding) + cache in-memory
builder.Services.AddMemoryCache();
builder.Services.AddHttpClient<ICepService, ViaCepService>();
builder.Services.AddHttpClient<IGeocodingService, NominatimGeocodingService>();

// CORS (frontend Next.js em App:AllowedOrigins, separado por vírgula/ponto e vírgula)
var allowedOrigins = (builder.Configuration["App:AllowedOrigins"] ?? "http://localhost:3000")
    .Split(new[] { ',', ';' }, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
{
    options.AddPolicy("WebApp", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// JWT Bearer
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((opt, jwtOpts) =>
    {
        var tokenService = new JwtTokenService(jwtOpts);
        opt.TokenValidationParameters = tokenService.GetValidationParameters();
    });
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("SuperAdmin", policy =>
        policy.RequireClaim("is_superadmin", "true"));
});

// OpenAPI + Scalar
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(opt =>
{
    opt.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    // Scalar UI em /scalar/v1 (abre direto no browser via launchSettings)
    app.MapScalarApiReference(options =>
    {
        options
            .WithTitle("HireBridge API")
            .WithTheme(ScalarTheme.Purple)
            .WithDefaultHttpClient(ScalarTarget.CSharp, ScalarClient.HttpClient);
    });
}

// Serilog por fora do tratamento de exceções para registrar o status final
// (ex.: 422/400/403) em vez de 500 em exceções já tratadas pelo middleware.
app.UseSerilogRequestLogging();
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseMiddleware<NulSanitizationMiddleware>();
app.UseCors("WebApp");
app.UseAuthentication();
app.UseMiddleware<TenantMiddleware>();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "Healthy", check = "live" })).WithName("HealthLive").WithTags("Health");
app.MapGet("/health/ready", () => Results.Ok(new { status = "Healthy", check = "ready" })).WithName("HealthReady").WithTags("Health");
app.MapAuthEndpoints();
app.MapMeEndpoints();
app.MapCompanyEndpoints();
app.MapCompanyExtrasEndpoints();
app.MapJobEndpoints();
app.MapCompanyPageEndpoints();
app.MapPublicEndpoints();
app.MapSearchEndpoints();
app.MapCandidateEndpoints();
app.MapCandidateExtrasEndpoints();
app.MapResumeEndpoints();
app.MapResumeExtrasEndpoints();
app.MapApplicationEndpoints();
app.MapPipelineEndpoints();
app.MapInterviewOfferEndpoints();
app.MapMatchingEndpoints();
app.MapAiEndpoints();
app.MapAnalyticsEndpoints();
app.MapBillingEndpoints();
app.MapBillingExtrasEndpoints();
app.MapAdminEndpoints();
app.MapAdminExtrasEndpoints();
app.MapNotificationEndpoints();
app.MapLgpdEndpoints();

app.Run();

public partial class Program { }
