using System.Globalization;
using System.Text;
using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record ExportApplicationsCsvQuery(Guid UserId, Guid JobId, string? Status) : IRequest<Result<ExportCsvResponse>>;

public sealed record ExportCsvResponse(string FileName, string ContentType, byte[] Content);

public sealed class ExportApplicationsCsvHandler(
    IJobRepository jobs,
    IApplicationRepository applications,
    ICandidateProfileRepository profiles,
    IMembershipService memberships)
    : IRequestHandler<ExportApplicationsCsvQuery, Result<ExportCsvResponse>>
{
    public async Task<Result<ExportCsvResponse>> Handle(ExportApplicationsCsvQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<ExportCsvResponse>(Error.NotFound());
        await memberships.EnsureRoleAsync(query.UserId, job.CompanyId, CompanyRole.Admin, ct);

        var apps = await applications.ListByJobAsync(query.JobId, query.Status, null, ct);

        var sb = new StringBuilder();
        sb.AppendLine("applicationId,candidateId,candidateName,headline,status,stageId,source,matchScore,appliedAt,lastStageAt,slaDueAt,rejectionReason");

        foreach (var a in apps)
        {
            var p = await profiles.GetByUserIdAsync(a.CandidateId, ct);
            var name = Escape(p?.Headline ?? "Candidato");
            var headline = Escape(p?.Headline ?? "");
            sb.AppendLine(string.Join(",",
                a.Id,
                a.CandidateId,
                name,
                headline,
                a.Status.ToString().ToLowerInvariant(),
                a.StageId?.ToString() ?? "",
                a.Source.ToString().ToLowerInvariant(),
                a.MatchScore?.ToString(CultureInfo.InvariantCulture) ?? "",
                a.AppliedAt.ToString("O"),
                a.LastStageAt.ToString("O"),
                a.SlaDueAt?.ToString("O") ?? "",
                Escape(a.RejectionReason ?? "")));
        }

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        var fileName = $"applications-{job.Slug}-{DateTime.UtcNow:yyyyMMdd-HHmm}.csv";
        return Result.Success(new ExportCsvResponse(fileName, "text/csv", bytes));
    }

    private static string Escape(string value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        if (value.Contains(',') || value.Contains('"') || value.Contains('\n'))
            return $"\"{value.Replace("\"", "\"\"")}\"";
        return value;
    }
}
