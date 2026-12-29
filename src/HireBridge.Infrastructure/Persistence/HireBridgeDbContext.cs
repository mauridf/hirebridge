using System.Linq.Expressions;
using System.Reflection;
using HireBridge.Application.Common;
using HireBridge.Domain.Admin;
using HireBridge.Domain.Ai;
using HireBridge.Domain.Analytics;
using HireBridge.Domain.Ats;
using HireBridge.Domain.Billing;
using HireBridge.Domain.Candidates;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Content;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Jobs;
using HireBridge.Domain.Notify;
using Microsoft.EntityFrameworkCore;
using Applications = HireBridge.Domain.Ats.Application;

namespace HireBridge.Infrastructure.Persistence;

public sealed class HireBridgeDbContext(
    DbContextOptions<HireBridgeDbContext> options,
    ITenantContextAccessor? tenantAccessor = null)
    : DbContext(options)
{
    private readonly ITenantContextAccessor? _tenantAccessor = tenantAccessor;

    public DbSet<User> Users => Set<User>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<EmailToken> EmailTokens => Set<EmailToken>();
    public DbSet<Consent> Consents => Set<Consent>();
    public DbSet<LoginAttempt> LoginAttempts => Set<LoginAttempt>();

    // Company
    public DbSet<HireBridge.Domain.Companies.Company> Companies => Set<HireBridge.Domain.Companies.Company>();
    public DbSet<CompanyAddress> CompanyAddresses => Set<CompanyAddress>();
    public DbSet<CompanyMembership> CompanyMemberships => Set<CompanyMembership>();
    public DbSet<CompanyInvitation> CompanyInvitations => Set<CompanyInvitation>();
    public DbSet<CompanyFollow> CompanyFollows => Set<CompanyFollow>();

    // Job
    public DbSet<Skill> Skills => Set<Skill>();
    public DbSet<Job> Jobs => Set<Job>();
    public DbSet<SavedJob> SavedJobs => Set<SavedJob>();
    public DbSet<JobAlert> JobAlerts => Set<JobAlert>();

    // Content
    public DbSet<CompanyPage> CompanyPages => Set<CompanyPage>();
    public DbSet<PageVersion> PageVersions => Set<PageVersion>();
    public DbSet<CandidatePage> CandidatePages => Set<CandidatePage>();

    // Candidate
    public DbSet<CandidateProfile> CandidateProfiles => Set<CandidateProfile>();
    public DbSet<CandidateExperience> CandidateExperiences => Set<CandidateExperience>();
    public DbSet<CandidateEducation> CandidateEducations => Set<CandidateEducation>();
    public DbSet<CandidateSkill> CandidateSkills => Set<CandidateSkill>();
    public DbSet<CandidateLanguage> CandidateLanguages => Set<CandidateLanguage>();
    public DbSet<CandidateCertification> CandidateCertifications => Set<CandidateCertification>();
    public DbSet<CandidateProject> CandidateProjects => Set<CandidateProject>();
    public DbSet<CandidatePreference> CandidatePreferences => Set<CandidatePreference>();
    public DbSet<CandidateDocument> CandidateDocuments => Set<CandidateDocument>();
    public DbSet<CandidateResume> CandidateResumes => Set<CandidateResume>();

    // ATS
    public DbSet<Applications> Applications => Set<Applications>();
    public DbSet<TalentPoolEntry> TalentPoolEntries => Set<TalentPoolEntry>();

    // Interviews
    public DbSet<Interview> Interviews => Set<Interview>();
    public DbSet<Offer> Offers => Set<Offer>();

    // Ai
    public DbSet<AiRun> AiRuns => Set<AiRun>();
    public DbSet<AiArtifact> AiArtifacts => Set<AiArtifact>();
    public DbSet<AiFeedback> AiFeedbacks => Set<AiFeedback>();
    public DbSet<AiUsageCounter> AiUsageCounters => Set<AiUsageCounter>();

    // Metrics
    public DbSet<AnalyticsEvent> AnalyticsEvents => Set<AnalyticsEvent>();
    public DbSet<DailyCompanyMetrics> DailyCompanyMetrics => Set<DailyCompanyMetrics>();
    public DbSet<DailyPlatformMetrics> DailyPlatformMetrics => Set<DailyPlatformMetrics>();

    // Billing
    public DbSet<Plan> Plans => Set<Plan>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<Invoice> Invoices => Set<Invoice>();
    public DbSet<PaymentEvent> PaymentEvents => Set<PaymentEvent>();
    public DbSet<CreditLedger> CreditLedgers => Set<CreditLedger>();
    public DbSet<Coupon> Coupons => Set<Coupon>();

    // Admin
    public DbSet<PlatformSetting> PlatformSettings => Set<PlatformSetting>();
    public DbSet<FeatureFlag> FeatureFlags => Set<FeatureFlag>();
    public DbSet<ModerationCase> ModerationCases => Set<ModerationCase>();
    public DbSet<LgpdRequest> LgpdRequests => Set<LgpdRequest>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    // Integrations
    public DbSet<HireBridge.Domain.Integrations.IntegrationConnection> IntegrationConnections => Set<HireBridge.Domain.Integrations.IntegrationConnection>();
    public DbSet<HireBridge.Domain.Integrations.CompanyApiKey> CompanyApiKeys => Set<HireBridge.Domain.Integrations.CompanyApiKey>();
    public DbSet<HireBridge.Domain.Integrations.Webhook> Webhooks => Set<HireBridge.Domain.Integrations.Webhook>();
    public DbSet<HireBridge.Domain.Integrations.WebhookDelivery> WebhookDeliveries => Set<HireBridge.Domain.Integrations.WebhookDelivery>();

    // Billing extras
    public DbSet<CompanyFiscalData> CompanyFiscalData => Set<CompanyFiscalData>();

    // Analytics extras
    public DbSet<AnalyticsExport> AnalyticsExports => Set<AnalyticsExport>();

    // Notify
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();
    public DbSet<EmailLog> EmailLogs => Set<EmailLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasPostgresExtension("vector");
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(HireBridgeDbContext).Assembly);

        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (!typeof(ITenantEntity).IsAssignableFrom(entityType.ClrType))
                continue;

            var method = typeof(HireBridgeDbContext)
                .GetMethod(nameof(ApplyTenantFilter), BindingFlags.NonPublic | BindingFlags.Instance)!
                .MakeGenericMethod(entityType.ClrType);
            method.Invoke(this, [modelBuilder]);
        }

        base.OnModelCreating(modelBuilder);
    }

    private void ApplyTenantFilter<TEntity>(ModelBuilder modelBuilder)
        where TEntity : class, ITenantEntity
    {
        Expression<Func<TEntity, bool>> filter = e =>
            _tenantAccessor == null
            || _tenantAccessor.Current.IsSuperAdmin
            || e.CompanyId == _tenantAccessor.Current.CompanyId;

        modelBuilder.Entity<TEntity>().HasQueryFilter(filter);
    }
}
