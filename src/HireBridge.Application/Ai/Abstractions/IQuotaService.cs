using HireBridge.Domain.Ai;
using HireBridge.Domain.Ai.Enums;

namespace HireBridge.Application.Ai.Abstractions;

public interface IQuotaService
{
    Task<bool> CanUseAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default);
    Task ConsumeAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default);
    Task<int> GetRemainingAsync(Guid? companyId, Guid? userId, AiFeature feature, CancellationToken ct = default);
}
