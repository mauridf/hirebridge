using System.Text;
using System.Text.Json;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Application.Lgpd.Abstractions;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace HireBridge.Infrastructure.Lgpd;

/// <summary>
/// Exporta todos os dados do titular em JSON e PDF (portabilidade LGPD).
/// Inclui: perfil, experiências, formação, skills, idiomas, certificações, projetos,
/// preferências, currículos, candidaturas, entrevistas, propostas, consentimentos, notificações.
/// </summary>
public sealed class DataExportService(
    HireBridgeDbContext db,
    ICandidateProfileRepository profiles,
    ICandidateExperienceRepository experiences,
    ICandidateEducationRepository educations,
    ICandidateSkillRepository skills,
    ICandidateLanguageRepository languages,
    ICandidateCertificationRepository certifications,
    ICandidateProjectRepository projects,
    ICandidatePreferenceRepository preferences,
    ICandidateResumeRepository resumes,
    IConsentRepository consents) : IDataExportService
{
    public async Task<DataExportResult> ExportAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        var profile = await profiles.GetByUserIdAsync(userId, ct);
        var exps = await experiences.ListByUserAsync(userId, ct);
        var edus = await educations.ListByUserAsync(userId, ct);
        var skillList = await skills.ListByUserAsync(userId, ct);
        var langs = await languages.ListByUserAsync(userId, ct);
        var certs = await certifications.ListByUserAsync(userId, ct);
        var projs = await projects.ListByUserAsync(userId, ct);
        var pref = await preferences.GetByUserIdAsync(userId, ct);
        var resumeList = await resumes.ListByUserAsync(userId, ct);
        var consentList = await consents.GetByUserIdAsync(userId, ct);

        var applications = await db.Applications.Where(a => a.CandidateId == userId).ToListAsync(ct);
        var interviews = await db.Interviews.Where(i => db.Applications.Any(a => a.Id == i.ApplicationId && a.CandidateId == userId)).ToListAsync(ct);
        var offers = await db.Offers.Where(o => db.Applications.Any(a => a.Id == o.ApplicationId && a.CandidateId == userId)).ToListAsync(ct);
        var notifications = await db.Notifications.Where(n => n.UserId == userId).ToListAsync(ct);

        var export = new
        {
            exportedAt = DateTime.UtcNow,
            user = new { user?.Id, user?.FullName, user?.Email, user?.PhoneE164, user?.Locale, user?.Timezone, user?.CreatedAt },
            profile = new
            {
                profile?.Headline,
                profile?.Summary,
                profile?.City,
                profile?.State,
                profile?.Country,
                profile?.LinkedinUrl,
                profile?.GithubUrl,
                profile?.PortfolioUrl,
                profile?.WebsiteUrl,
                profile?.DesiredRole,
                profile?.DesiredSeniority,
                profile?.DesiredSalaryCents,
                profile?.Availability,
                profile?.WillingToRelocate,
                profile?.Visibility,
                profile?.IsPcd,
                profile?.Gender,
                profile?.RaceColor
            },
            experiences = exps.Select(e => new { e.CompanyName, e.Title, e.StartDate, e.EndDate, e.IsCurrent, e.Description }),
            education = edus.Select(e => new { e.Institution, e.Degree, e.Level, e.StartYear, e.EndYear, e.Status }),
            skills = skillList.Select(s => new { s.SkillId, s.Level, s.YearsExperience, s.Evidence }),
            languages = langs.Select(l => new { l.Language, l.Proficiency }),
            certifications = certs.Select(c => new { c.Name, c.Issuer, c.IssueDate, c.ExpiryDate }),
            projects = projs.Select(p => new { p.Name, p.Description, p.Url, p.Stack }),
            preferences = pref is null ? null : new { pref.DesiredTitles, pref.DesiredLocations, pref.DesiredWorkModels, pref.DesiredContracts, pref.MinSalaryCents, pref.Availability },
            resumes = resumeList.Select(r => new { r.Id, r.Name, r.Template, r.Status, r.AtsScore, r.CreatedAt }),
            applications = applications.Select(a => new { a.Id, a.JobId, a.Status, a.AppliedAt, a.HiredAt }),
            interviews = interviews.Select(i => new { i.Id, i.ApplicationId, i.Title, i.ScheduledAt, i.Status }),
            offers = offers.Select(o => new { o.Id, o.ApplicationId, o.Title, o.SalaryCents, o.Status, o.ExpiresAt }),
            consents = consentList.Select(c => new { c.Type, c.Version, c.Granted, c.CreatedAt }),
            notifications = notifications.Select(n => new { n.Type, n.Title, n.CreatedAt })
        };

        var json = JsonSerializer.Serialize(export, new JsonSerializerOptions { WriteIndented = true });
        var jsonBytes = Encoding.UTF8.GetBytes(json);

        var pdfBytes = GeneratePdf(export);

        return new DataExportResult(jsonBytes, pdfBytes, $"hirebridge-export-{userId}-{DateTime.UtcNow:yyyyMMdd}.zip");
    }

    private static byte[] GeneratePdf(object export)
    {
        // Gera um PDF simples via QuestPDF (reutilizando a lib da E12).
        QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;
        var json = JsonSerializer.Serialize(export, new JsonSerializerOptions { WriteIndented = true });
        return QuestPDF.Fluent.Document.Create(c => c.Page(p =>
        {
            p.Size(QuestPDF.Helpers.PageSizes.A4);
            p.Margin(1.5f, QuestPDF.Infrastructure.Unit.Centimetre);
            p.Content().Text(json).FontSize(8);
        })).GeneratePdf();
    }
}
