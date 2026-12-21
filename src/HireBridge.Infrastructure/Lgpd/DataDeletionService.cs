using HireBridge.Application.Common;
using HireBridge.Application.Lgpd.Abstractions;
using HireBridge.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HireBridge.Infrastructure.Lgpd;

/// <summary>
/// Exclusão/anonimização dos dados do titular.
/// - User: anonimiza (email, nome, telefone, senha).
/// - CandidateProfile: soft delete.
/// - Resumes: exclui.
/// - Applications: anonimiza (coverLetter, matchBreakdown, rejectionReason).
/// - Consents: mantém (obrigação legal de auditoria).
/// - Audit logs: mantém (obrigação legal).
/// </summary>
public sealed class DataDeletionService(HireBridgeDbContext db, IUnitOfWork uow) : IDataDeletionService
{
    public async Task DeleteAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is not null)
        {
            user.Anonymize();
        }

        var profile = await db.CandidateProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (profile is not null)
        {
            profile.SoftDelete();
        }

        // Exclui currículos
        var resumes = await db.CandidateResumes.Where(r => r.UserId == userId).ToListAsync(ct);
        db.CandidateResumes.RemoveRange(resumes);

        // Anonimiza candidaturas
        var apps = await db.Applications.Where(a => a.CandidateId == userId).ToListAsync(ct);
        foreach (var a in apps)
        {
            a.AnonymizeForLgpd();
        }

        // Exclui documentos
        var docs = await db.CandidateDocuments.Where(d => d.UserId == userId).ToListAsync(ct);
        db.CandidateDocuments.RemoveRange(docs);

        // Exclui sessões e tokens
        var sessions = await db.Sessions.Where(s => s.UserId == userId).ToListAsync(ct);
        db.Sessions.RemoveRange(sessions);
        var tokens = await db.EmailTokens.Where(t => t.UserId == userId).ToListAsync(ct);
        db.EmailTokens.RemoveRange(tokens);

        await uow.SaveChangesAsync(ct);
    }
}
