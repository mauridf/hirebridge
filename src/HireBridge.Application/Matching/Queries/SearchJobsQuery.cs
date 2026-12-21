using HireBridge.Application.Matching.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Matching.Queries;

public sealed record SearchJobsQuery(JobSearchFilters Filters) : IRequest<Result<SearchJobsResponse>>;
public sealed record SearchJobsResponse(IReadOnlyList<JobSearchHit> Items, int Page, int PageSize, int Total);

public sealed class SearchJobsHandler(ISearchRepository search, IEmbeddingService embeddings)
    : IRequestHandler<SearchJobsQuery, Result<SearchJobsResponse>>
{
    public async Task<Result<SearchJobsResponse>> Handle(SearchJobsQuery query, CancellationToken ct)
    {
        float[]? emb = null;
        if (!string.IsNullOrWhiteSpace(query.Filters.Q))
            emb = await embeddings.GenerateAsync(query.Filters.Q, ct);

        var hits = await search.SearchJobsAsync(query.Filters, emb, ct);
        return Result.Success(new SearchJobsResponse(hits, query.Filters.Page, query.Filters.PageSize, hits.Count));
    }
}
