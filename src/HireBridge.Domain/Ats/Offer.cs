using HireBridge.Domain.Ats.Enums;
using HireBridge.Domain.Common;

namespace HireBridge.Domain.Ats;

/// <summary>
/// Proposta. Alinhado a ats.offers (MODELAGEM_BANCO seção 5.5).
/// </summary>
public sealed class Offer : AggregateRoot
{
    public Guid ApplicationId { get; private set; }
    public Guid CompanyId { get; private set; }
    public string Title { get; private set; } = default!;
    public int SalaryCents { get; private set; }
    public string Currency { get; private set; } = "BRL";
    public string ContractType { get; private set; } = "clt";
    public string BenefitsJson { get; private set; } = "[]";
    public DateOnly? StartDate { get; private set; }
    public DateTime ExpiresAt { get; private set; }
    public OfferStatus Status { get; private set; } = OfferStatus.Draft;
    public DateTime? SentAt { get; private set; }
    public DateTime? RespondedAt { get; private set; }
    public string? ResponseIp { get; private set; }
    public string? ResponseHash { get; private set; }
    public Guid CreatedBy { get; private set; }
    public DateTime CreatedAt { get; private set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private Offer() { }

    public static Offer Create(
        Guid applicationId, Guid companyId, string title, int salaryCents, string currency,
        string contractType, string benefitsJson, DateOnly? startDate, DateTime expiresAt, Guid createdBy)
    {
        return new Offer
        {
            ApplicationId = applicationId,
            CompanyId = companyId,
            Title = title.Trim(),
            SalaryCents = salaryCents,
            Currency = currency,
            ContractType = contractType,
            BenefitsJson = string.IsNullOrWhiteSpace(benefitsJson) ? "[]" : benefitsJson,
            StartDate = startDate,
            ExpiresAt = expiresAt,
            Status = OfferStatus.Draft,
            CreatedBy = createdBy
        };
    }

    public void UpdateTerms(string title, int salaryCents, string currency, string contractType,
        string benefitsJson, DateOnly? startDate, DateTime expiresAt)
    {
        Title = title.Trim();
        SalaryCents = salaryCents;
        Currency = currency;
        ContractType = contractType;
        BenefitsJson = string.IsNullOrWhiteSpace(benefitsJson) ? "[]" : benefitsJson;
        StartDate = startDate;
        ExpiresAt = expiresAt;
        UpdatedAt = DateTime.UtcNow;
    }

    public Result Send(DateTime now)
    {
        if (Status != OfferStatus.Draft)
            return Result.Failure(Error.Validation("Proposta já enviada ou encerrada.", "OFFER_INVALID_TRANSITION"));
        if (ExpiresAt <= now)
            return Result.Failure(Error.Validation("Data de expiração deve ser futura.", "VALIDATION_ERROR"));
        Status = OfferStatus.Sent;
        SentAt = now;
        UpdatedAt = now;
        AddDomainEvent(new OfferSent(Id, ApplicationId, CompanyId));
        return Result.Success();
    }

    public Result Accept(string? ip, string? responseHash)
    {
        if (Status == OfferStatus.Accepted)
            return Result.Failure(Error.Conflict("OFFER_ALREADY_RESPONDED", "Proposta já aceita."));
        if (Status == OfferStatus.Declined)
            return Result.Failure(Error.Conflict("OFFER_ALREADY_RESPONDED", "Proposta já recusada."));
        if (Status != OfferStatus.Sent)
            return Result.Failure(Error.Validation("Proposta não está aguardando resposta.", "OFFER_INVALID_TRANSITION"));
        if (ExpiresAt <= DateTime.UtcNow)
            return Result.Failure(Error.Conflict("OFFER_EXPIRED", "Proposta expirada."));

        Status = OfferStatus.Accepted;
        RespondedAt = DateTime.UtcNow;
        ResponseIp = ip;
        ResponseHash = responseHash;
        UpdatedAt = DateTime.UtcNow;
        AddDomainEvent(new OfferAccepted(Id, ApplicationId, CompanyId));
        return Result.Success();
    }

    public Result Decline(string? ip, string? responseHash)
    {
        if (Status == OfferStatus.Accepted || Status == OfferStatus.Declined)
            return Result.Failure(Error.Conflict("OFFER_ALREADY_RESPONDED", "Proposta já respondida."));
        if (Status != OfferStatus.Sent)
            return Result.Failure(Error.Validation("Proposta não está aguardando resposta.", "OFFER_INVALID_TRANSITION"));
        if (ExpiresAt <= DateTime.UtcNow)
            return Result.Failure(Error.Conflict("OFFER_EXPIRED", "Proposta expirada."));

        Status = OfferStatus.Declined;
        RespondedAt = DateTime.UtcNow;
        ResponseIp = ip;
        ResponseHash = responseHash;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public Result Cancel()
    {
        if (Status is OfferStatus.Accepted or OfferStatus.Declined)
            return Result.Failure(Error.Validation("Proposta já respondida.", "OFFER_ALREADY_RESPONDED"));
        Status = OfferStatus.Canceled;
        UpdatedAt = DateTime.UtcNow;
        return Result.Success();
    }

    public void MarkExpired()
    {
        Status = OfferStatus.Expired;
        UpdatedAt = DateTime.UtcNow;
    }
}

public sealed record OfferSent(Guid OfferId, Guid ApplicationId, Guid CompanyId) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();
    public DateTime OccurredAt { get; } = DateTime.UtcNow;
}

public sealed record OfferAccepted(Guid OfferId, Guid ApplicationId, Guid CompanyId) : IDomainEvent
{
    public Guid EventId { get; } = Guid.NewGuid();
    public DateTime OccurredAt { get; } = DateTime.UtcNow;
}
