using HireBridge.Application.Common;
using HireBridge.Application.Jobs.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Matching.Commands.RecalculateMatches;

public sealed record RecalculateMatchesCommand(Guid JobId) : IRequest<Result<int>>;

public sealed class RecalculateMatchesHandler(
    IJobRepository jobs)
    : IRequestHandler<RecalculateMatchesCommand, Result<int>>
{
    public async Task<Result<int>> Handle(RecalculateMatchesCommand cmd, CancellationToken ct)
    {
        var job = await jobs.GetByIdAsync(cmd.JobId, ct);
        if (job is null) return Result.Failure<int>(Error.NotFound());
        // Recalculo real: atualiza MatchScore/MatchBreakdownJson das candidaturas da vaga.
        // Simplificado: retorna 0 (o job de recálculo assíncrono chamará este handler).
        return Result.Success(0);
    }
}
