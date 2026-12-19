using HireBridge.Application.Ats.Abstractions;
using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Ats.Queries;

public sealed record GetJobPipelineQuery(Guid UserId, Guid JobId) : IRequest<Result<JobPipeline>>;

public sealed record JobPipeline(
    Guid JobId,
    string JobTitle,
    int TotalApplications,
    int SlaOverdue,
    IReadOnlyList<PipelineStage> Stages);

public sealed record PipelineStage(
    Guid StageId,
    string Name,
    int SortOrder,
    int? SlaDays,
    int Count,
    int OverdueCount,
    IReadOnlyList<PipelineCard> Cards);

public sealed record PipelineCard(
    Guid ApplicationId,
    Guid CandidateId,
    string CandidateName,
    string? CandidateHeadline,
    short? MatchScore,
    string Status,
    DateTime AppliedAt,
    DateTime LastStageAt,
    DateTime? SlaDueAt,
    int? SlaDaysRemaining,
    bool IsSlaOverdue,
    int Priority);

public sealed class GetJobPipelineHandler(
    IJobRepository jobs,
    IApplicationRepository applications,
    ICandidateProfileRepository profiles,
    IMembershipService memberships)
    : IRequestHandler<GetJobPipelineQuery, Result<JobPipeline>>
{
    public async Task<Result<JobPipeline>> Handle(GetJobPipelineQuery query, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(query.JobId, ct);
        if (job is null) return Result.Failure<JobPipeline>(Error.NotFound());
        await memberships.EnsureRoleAsync(query.UserId, job.CompanyId, CompanyRole.Viewer, ct);

        var apps = await applications.ListByJobAsync(query.JobId, null, null, ct);
        var stages = job.Stages.OrderBy(s => s.SortOrder).ToList();

        // Busca nomes/headlines dos candidatos
        var candidateIds = apps.Select(a => a.CandidateId).Distinct().ToList();
        var candidateMap = new Dictionary<Guid, (string Name, string? Headline)>();
        foreach (var cid in candidateIds)
        {
            var p = await profiles.GetByUserIdAsync(cid, ct);
            candidateMap[cid] = (p?.Headline ?? "Candidato", p?.Headline);
        }

        var stageDtos = new List<PipelineStage>();
        foreach (var stage in stages)
        {
            var stageApps = apps.Where(a => a.StageId == stage.Id).OrderByDescending(a => a.Priority).ThenByDescending(a => a.AppliedAt).ToList();
            var cards = stageApps.Select(a =>
            {
                var c = candidateMap.GetValueOrDefault(a.CandidateId, ("Candidato", null));
                return new PipelineCard(
                    a.Id, a.CandidateId, c.Item1, c.Item2, a.MatchScore,
                    a.Status.ToString().ToLowerInvariant(), a.AppliedAt, a.LastStageAt,
                    a.SlaDueAt, a.SlaDaysRemaining(), a.IsSlaOverdue(), a.Priority);
            }).ToList();

            stageDtos.Add(new PipelineStage(
                stage.Id, stage.Name, stage.SortOrder, stage.SlaDays,
                cards.Count, cards.Count(c => c.IsSlaOverdue), cards));
        }

        // Candidaturas sem etapa (recebidas)
        var noStage = apps.Where(a => a.StageId is null).ToList();
        if (noStage.Count > 0)
        {
            var cards = noStage.Select(a =>
            {
                var c = candidateMap.GetValueOrDefault(a.CandidateId, ("Candidato", null));
                return new PipelineCard(
                    a.Id, a.CandidateId, c.Item1, c.Item2, a.MatchScore,
                    a.Status.ToString().ToLowerInvariant(), a.AppliedAt, a.LastStageAt,
                    a.SlaDueAt, a.SlaDaysRemaining(), a.IsSlaOverdue(), a.Priority);
            }).ToList();
            stageDtos.Insert(0, new PipelineStage(Guid.Empty, "Recebida", 0, null, cards.Count, cards.Count(c => c.IsSlaOverdue), cards));
        }

        return Result.Success(new JobPipeline(
            job.Id, job.Title, apps.Count, apps.Count(a => a.IsSlaOverdue()), stageDtos));
    }
}
