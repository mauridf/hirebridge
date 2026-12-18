using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Companies.Commands.CreateCompany;

public sealed record CreateCompanyCommand(
    Guid UserId,
    string LegalName,
    string TradeName,
    string Slug,
    string? Cnpj,
    string? Segment,
    string? Size,
    string? Description,
    string? Website,
    string? Email,
    string? Phone) : IRequest<Result<CreateCompanyResponse>>;

public sealed record CreateCompanyResponse(Guid Id, string Slug, string TradeName);

public sealed class CreateCompanyValidator : AbstractValidator<CreateCompanyCommand>
{
    public CreateCompanyValidator()
    {
        RuleFor(x => x.LegalName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.TradeName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(120)
            .Matches("^[a-z0-9]+(?:-[a-z0-9]+)*$").WithMessage("Slug deve conter apenas letras minúsculas, números e hífens.");
    }
}

public sealed class CreateCompanyHandler(
    ICompanyRepository companies,
    ICompanyMembershipRepository memberships,
    IUnitOfWork uow)
    : IRequestHandler<CreateCompanyCommand, Result<CreateCompanyResponse>>
{
    public async Task<Result<CreateCompanyResponse>> Handle(CreateCompanyCommand cmd, CancellationToken ct)
    {
        var slug = cmd.Slug.Trim().ToLowerInvariant();
        if (await companies.SlugExistsAsync(slug, ct))
            return Result.Failure<CreateCompanyResponse>(Error.Conflict("COMPANY_SLUG_TAKEN", "Slug já em uso."));

        if (!string.IsNullOrWhiteSpace(cmd.Cnpj) && await companies.CnpjExistsAsync(cmd.Cnpj, ct))
            return Result.Failure<CreateCompanyResponse>(Error.Conflict("CNPJ_ALREADY_EXISTS", "CNPJ já cadastrado."));

        var company = HireBridge.Domain.Companies.Company.Create(cmd.LegalName, cmd.TradeName, slug, cmd.Cnpj, cmd.UserId);
        company.UpdateProfile(cmd.LegalName, cmd.TradeName, cmd.Segment, cmd.Size, cmd.Description, null, null, cmd.Website, cmd.Email, cmd.Phone, null, null);

        await companies.AddAsync(company, ct);
        await memberships.AddAsync(CompanyMembership.Create(cmd.UserId, company.Id, CompanyRole.Owner), ct);
        await uow.SaveChangesAsync(ct);

        return Result.Success(new CreateCompanyResponse(company.Id, company.Slug, company.TradeName));
    }
}
