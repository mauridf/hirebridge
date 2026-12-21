using HireBridge.Application.Common;
using HireBridge.Application.Matching.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Matching.Queries;

public sealed record SearchCandidatesQuery(CandidateSearchFilters Filters) : IRequest<Result<SearchCandidatesResponse>>;
public sealed record SearchCandidatesResponse(IReadOnlyList<CandidateSearchHit> Items, int Page, int PageSize);

public sealed class SearchCandidatesHandler(ISearchRepository search, IEmbeddingService embeddings)
    : IRequestHandler<SearchCandidatesQuery, Result<SearchCandidatesResponse>>
{
    public async Task<Result<SearchCandidatesResponse>> Handle(SearchCandidatesQuery query, CancellationToken ct)
    {
        float[]? emb = null;
        if (!string.IsNullOrWhiteSpace(query.Filters.Q))
            emb = await embeddings.GenerateAsync(query.Filters.Q, ct);

        var hits = await search.SearchCandidatesAsync(query.Filters, emb, ct);
        return Result.Success(new SearchCandidatesResponse(hits, query.Filters.Page, query.Filters.PageSize));
    }
}
