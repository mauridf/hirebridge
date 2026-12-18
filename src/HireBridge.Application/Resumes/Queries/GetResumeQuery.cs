using HireBridge.Application.Candidates.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Resumes.Queries;

public sealed record GetResumeQuery(Guid UserId, Guid ResumeId) : IRequest<Result<ResumeDetail>>;

public sealed record ResumeDetail(
    Guid Id, string Name, string Template, Guid? TargetJobId, string ContentJson,
    string Status, short? AtsScore, string? AtsReportJson, Guid? PdfFileId, Guid? DocxFileId,
    bool IsPrimary, DateTime CreatedAt, DateTime UpdatedAt);

public sealed class GetResumeHandler(ICandidateResumeRepository resumes)
    : IRequestHandler<GetResumeQuery, Result<ResumeDetail>>
{
    public async Task<Result<ResumeDetail>> Handle(GetResumeQuery query, CancellationToken ct)
    {
        var r = await resumes.GetByIdAsync(query.ResumeId, query.UserId, ct);
        if (r is null) return Result.Failure<ResumeDetail>(Error.NotFound());
        return Result.Success(new ResumeDetail(r.Id, r.Name, r.Template, r.TargetJobId, r.ContentJson,
            r.Status.ToString().ToLowerInvariant(), r.AtsScore, r.AtsReportJson, r.PdfFileId, r.DocxFileId,
            r.IsPrimary, r.CreatedAt, r.UpdatedAt));
    }
}
