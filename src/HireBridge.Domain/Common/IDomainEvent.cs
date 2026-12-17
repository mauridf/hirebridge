namespace HireBridge.Domain.Common;

/// <summary>
/// Evento de domínio (marcador). O contrato completo está na ARQUITETURA seção 10.2.
/// </summary>
public interface IDomainEvent
{
    Guid EventId { get; }
    DateTime OccurredAt { get; }
}
