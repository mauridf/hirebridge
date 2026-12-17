using System.Text.Json.Serialization;
using FluentValidation;
using HireBridge.Api.Endpoints;
using HireBridge.Api.Middlewares;
using HireBridge.Application.Common;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Identity.Commands.RegisterCandidate;
using HireBridge.Infrastructure.Configuration;
using HireBridge.Infrastructure.Identity;
using HireBridge.Infrastructure.Persistence;
using HireBridge.Infrastructure.Persistence.Repositories;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Serilog;

DotEnvLoader.Load();

var builder = WebApplication.CreateBuilder(args);

// Serilog
builder.Host.UseSerilog((ctx, cfg) => cfg
    .ReadFrom.Configuration(ctx.Configuration)
    .WriteTo.Console());

// DbContext (PostgreSQL 17)
builder.Services.AddDbContext<HireBridgeDbContext>(opt =>
    opt.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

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
builder.Services.AddSingleton<IEmailSender, EmailSenderStub>();

// JWT Bearer
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer();
builder.Services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
    .Configure<IOptions<JwtOptions>>((opt, jwtOpts) =>
    {
        var jwt = jwtOpts.Value;
        var tokenService = new JwtTokenService(jwtOpts);
        opt.TokenValidationParameters = tokenService.GetValidationParameters();
    });
builder.Services.AddAuthorization();

// OpenAPI + JSON
builder.Services.AddOpenApi();
builder.Services.ConfigureHttpJsonOptions(opt =>
{
    opt.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseSerilogRequestLogging();
app.UseMiddleware<ExceptionHandlingMiddleware>();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health/live", () => Results.Ok(new { status = "Healthy", check = "live" }))
   .WithName("HealthLive").WithTags("Health");
app.MapGet("/health/ready", () => Results.Ok(new { status = "Healthy", check = "ready" }))
   .WithName("HealthReady").WithTags("Health");

app.MapAuthEndpoints();

app.Run();

public partial class Program { }
