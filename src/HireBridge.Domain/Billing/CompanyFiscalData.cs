using HireBridge.Domain.Common;

namespace HireBridge.Domain.Billing;

/// <summary>
/// Dados fiscais da empresa usados na emissão de NF-e.
/// </summary>
public sealed class CompanyFiscalData : Entity
{
    public Guid CompanyId { get; private set; }
    public string LegalName { get; private set; } = default!;
    public string Cnpj { get; private set; } = default!;
    public string FinanceEmail { get; private set; } = default!;
    public string? MunicipalRegistration { get; private set; }
    public DateTime UpdatedAt { get; private set; } = DateTime.UtcNow;

    private CompanyFiscalData() { }

    public static CompanyFiscalData Create(Guid companyId, string legalName, string cnpj, string financeEmail, string? municipalRegistration)
        => new()
        {
            CompanyId = companyId,
            LegalName = legalName.Trim(),
            Cnpj = cnpj.Trim(),
            FinanceEmail = financeEmail.Trim().ToLowerInvariant(),
            MunicipalRegistration = municipalRegistration
        };

    public void Update(string legalName, string cnpj, string financeEmail, string? municipalRegistration)
    {
        LegalName = legalName.Trim();
        Cnpj = cnpj.Trim();
        FinanceEmail = financeEmail.Trim().ToLowerInvariant();
        MunicipalRegistration = municipalRegistration;
        UpdatedAt = DateTime.UtcNow;
    }
}
