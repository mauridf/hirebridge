using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using MediatR;

namespace HireBridge.Application.Companies.Queries;

public sealed record GetCompanyQuery(Guid UserId, Guid CompanyId) : IRequest<Result<CompanyDetail>>;

public sealed record CompanyDetail(
    Guid Id,
    string LegalName,
    string TradeName,
    string Slug,
    string? Cnpj,
    string? Segment,
    string? Size,
    string? Description,
    string? Culture,
    int? FoundedYear,
    string? Website,
    string? Email,
    string? PhoneE164,
    string? LinkedinUrl,
    string? InstagramUrl,
    string? LogoUrl,
    string? CoverUrl,
    string? PrimaryColor,
    string Status);

public sealed class GetCompanyHandler(
    ICompanyRepository companies,
    IMembershipService membership)
    : IRequestHandler<GetCompanyQuery, Result<CompanyDetail>>
{
    public async Task<Result<CompanyDetail>> Handle(GetCompanyQuery query, CancellationToken ct)
    {
        var m = await membership.GetActiveAsync(query.UserId, query.CompanyId, ct);
        if (m is null) return Result.Failure<CompanyDetail>(Error.Forbidden("TENANT_FORBIDDEN", "Sem acesso à empresa."));

        var c = await companies.GetByIdAsync(query.CompanyId, ct);
        if (c is null) return Result.Failure<CompanyDetail>(Error.NotFound());

        return Result.Success(new CompanyDetail(
            c.Id, c.LegalName, c.TradeName, c.Slug, c.Cnpj, c.Segment, c.Size, c.Description, c.Culture,
            c.FoundedYear, c.Website, c.Email, c.PhoneE164, c.LinkedinUrl, c.InstagramUrl,
            c.LogoUrl, c.CoverUrl, c.PrimaryColor, c.Status.ToString().ToLowerInvariant()));
    }
}
