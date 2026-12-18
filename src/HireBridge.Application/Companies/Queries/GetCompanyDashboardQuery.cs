using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using MediatR;

namespace HireBridge.Application.Companies.Queries;

public sealed record GetCompanyDashboardQuery(Guid UserId, Guid CompanyId) : IRequest<Result<CompanyDashboard>>;

public sealed record CompanyDashboard(
    int ActiveJobs,
    int PausedJobs,
    int ClosedJobs,
    int ApplicationsTotal,
    int ApplicationsNew,
    int Hires,
    decimal? AvgTimeToHireDays,
    int AiCreditsUsed,
    int AiCreditsLimit);

public sealed class GetCompanyDashboardHandler(IMembershipService membership)
    : IRequestHandler<GetCompanyDashboardQuery, Result<CompanyDashboard>>
{
    public async Task<Result<CompanyDashboard>> Handle(GetCompanyDashboardQuery query, CancellationToken ct)
    {
        var m = await membership.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<CompanyDashboard>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso à empresa."));

        // Dados reais virão das E09 (Jobs), E13 (Applications), E18 (Analytics), E19 (Billing).
        // Por enquanto, zeros.
        return Result.Success(new CompanyDashboard(0, 0, 0, 0, 0, 0, null, 0, 50));
    }
}
