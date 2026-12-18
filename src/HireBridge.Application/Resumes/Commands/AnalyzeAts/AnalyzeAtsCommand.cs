using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Application.Resumes.Common;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Commands.AnalyzeAts;

public sealed record AnalyzeAtsCommand(Guid UserId, Guid ResumeId, Guid? JobId) : IRequest<Result<AtsAnalysisResponse>>;

public sealed record AtsAnalysisResponse(
    int Score, string Band, AtsDimensions Dimensions, List<AtsIssue> Issues,
    List<string> MatchedKeywords, List<string> MissingKeywords, AtsScoreCalculator.AtsReadability Readability);

public sealed record AtsDimensions(int Parseability, int Keywords, int Experience, int Formatting, int Completeness);
public sealed record AtsIssue(string Code, string Severity, string Message, string? Suggestion);

public sealed class AnalyzeAtsHandler(
    ICandidateResumeRepository resumes,
    IJobRepository jobs,
    ISkillRepository skills,
    IUnitOfWork uow)
    : IRequestHandler<AnalyzeAtsCommand, Result<AtsAnalysisResponse>>
{
    public async Task<Result<AtsAnalysisResponse>> Handle(AnalyzeAtsCommand cmd, CancellationToken ct)
    {
        var resume = await resumes.GetByIdAsync(cmd.ResumeId, cmd.UserId, ct);
        if (resume is null) return Result.Failure<AtsAnalysisResponse>(Error.NotFound());

        var content = ResumeContent.FromJson(resume.ContentJson);

        List<JobKeyword>? jobKeywords = null;
        if (cmd.JobId.HasValue)
        {
            var job = await jobs.GetByIdAsync(cmd.JobId.Value, ct);
            if (job is not null)
            {
                var kws = new List<JobKeyword>();
                foreach (var js in job.Skills)
                {
                    var skill = await skills.GetByIdAsync(js.SkillId, ct);
                    if (skill is not null)
                        kws.Add(new JobKeyword(skill.Name, js.IsRequired ? 3 : 1, skill.Aliases ?? []));
                }
                jobKeywords = kws;
            }
        }

        var result = AtsScoreCalculator.Calculate(content, jobKeywords);

        resume.SetAts((short)result.Score, System.Text.Json.JsonSerializer.Serialize(new
        {
            score = result.Score,
            band = result.Band,
            dimensions = new
            {
                parseability = new { score = result.Dimensions.Parseability, weight = 25 },
                keywords = new { score = result.Dimensions.Keywords, weight = 25 },
                experience = new { score = result.Dimensions.Experience, weight = 20 },
                formatting = new { score = result.Dimensions.Formatting, weight = 15 },
                completeness = new { score = result.Dimensions.Completeness, weight = 15 }
            },
            issues = result.Issues.Select(i => new { code = i.Code, severity = i.Severity, message = i.Message, suggestion = i.Suggestion }),
            matchedKeywords = result.MatchedKeywords,
            missingKeywords = result.MissingKeywords,
            readability = result.Readability
        }));

        await uow.SaveChangesAsync(ct);

        return Result.Success(new AtsAnalysisResponse(
            result.Score, result.Band,
            new AtsDimensions(result.Dimensions.Parseability, result.Dimensions.Keywords, result.Dimensions.Experience, result.Dimensions.Formatting, result.Dimensions.Completeness),
            result.Issues.Select(i => new AtsIssue(i.Code, i.Severity, i.Message, i.Suggestion)).ToList(),
            result.MatchedKeywords, result.MissingKeywords, result.Readability));
    }
}
