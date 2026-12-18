using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Companies.Commands.UpdateCompany;

public sealed record UpdateCompanyCommand(
    Guid UserId,
    Guid CompanyId,
    string LegalName,
    string TradeName,
    string? Segment,
    string? Size,
    string? Description,
    string? Culture,
    int? FoundedYear,
    string? Website,
    string? Email,
    string? Phone,
    string? LinkedinUrl,
    string? InstagramUrl) : IRequest<Result>;

public sealed class UpdateCompanyValidator : AbstractValidator<UpdateCompanyCommand>
{
    public UpdateCompanyValidator()
    {
        RuleFor(x => x.LegalName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.TradeName).NotEmpty().MaximumLength(200);
    }
}

public sealed class UpdateCompanyHandler(
    ICompanyRepository companies,
    IMembershipService membership,
    IUnitOfWork uow)
    : IRequestHandler<UpdateCompanyCommand, Result>
{
    public async Task<Result> Handle(UpdateCompanyCommand cmd, CancellationToken ct)
    {
        await membership.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);

        var company = await companies.GetByIdAsync(cmd.CompanyId, ct);
        if (company is null) return Result.Failure(Error.NotFound());

        company.UpdateProfile(cmd.LegalName, cmd.TradeName, cmd.Segment, cmd.Size, cmd.Description, cmd.Culture,
            cmd.FoundedYear, cmd.Website, cmd.Email, cmd.Phone, cmd.LinkedinUrl, cmd.InstagramUrl);
        await uow.SaveChangesAsync(ct);

        return Result.Success();
    }
}
