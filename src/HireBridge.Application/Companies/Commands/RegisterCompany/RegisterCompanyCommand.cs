using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Identity.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Identity;
using HireBridge.Domain.Identity.Enums;
using MediatR;

namespace HireBridge.Application.Companies.Commands.RegisterCompany;

public sealed record RegisterCompanyCommand(
    string OwnerName,
    string Email,
    string Password,
    string CompanyName,
    string? CompanySlug,
    string? Cnpj,
    string? Phone,
    bool AcceptTerms,
    bool AcceptPrivacy) : IRequest<Result<RegisterCompanyResponse>>;

public sealed record RegisterCompanyResponse(
    Guid UserId,
    string Email,
    Guid CompanyId,
    string CompanySlug,
    string AccessToken,
    int ExpiresIn);

public sealed class RegisterCompanyValidator : AbstractValidator<RegisterCompanyCommand>
{
    public RegisterCompanyValidator()
    {
        RuleFor(x => x.OwnerName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(320);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(10).MaximumLength(128);
        RuleFor(x => x.CompanyName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.AcceptTerms).Equal(true);
        RuleFor(x => x.AcceptPrivacy).Equal(true);
    }
}

public sealed class RegisterCompanyHandler(
    IUserRepository users,
    IConsentRepository consents,
    ICompanyRepository companies,
    ICompanyMembershipRepository memberships,
    ISessionRepository sessions,
    IPasswordHasher passwordHasher,
    IAccessTokenService accessTokens,
    IRefreshTokenService refreshTokens,
    IUnitOfWork uow)
    : IRequestHandler<RegisterCompanyCommand, Result<RegisterCompanyResponse>>
{
    public async Task<Result<RegisterCompanyResponse>> Handle(RegisterCompanyCommand cmd, CancellationToken ct)
    {
        if (await users.EmailExistsAsync(cmd.Email, ct))
            return Result.Failure<RegisterCompanyResponse>(Error.Conflict("EMAIL_ALREADY_EXISTS", "E-mail já cadastrado."));

        var slug = string.IsNullOrWhiteSpace(cmd.CompanySlug)
            ? Slugify(cmd.CompanyName)
            : cmd.CompanySlug.Trim().ToLowerInvariant();

        if (await companies.SlugExistsAsync(slug, ct))
            return Result.Failure<RegisterCompanyResponse>(Error.Conflict("COMPANY_SLUG_TAKEN", "Slug já em uso."));

        if (!string.IsNullOrWhiteSpace(cmd.Cnpj) && await companies.CnpjExistsAsync(cmd.Cnpj, ct))
            return Result.Failure<RegisterCompanyResponse>(Error.Conflict("CNPJ_ALREADY_EXISTS", "CNPJ já cadastrado."));

        var user = User.CreateCompanyOwner(cmd.OwnerName, cmd.Email, passwordHasher.Hash(cmd.Password), cmd.Phone);
        await users.AddAsync(user, ct);

        await consents.AddAsync(Consent.Create(user.Id, ConsentType.Terms, "1.0", true, null, null), ct);
        await consents.AddAsync(Consent.Create(user.Id, ConsentType.Privacy, "1.0", true, null, null), ct);

        var company = HireBridge.Domain.Companies.Company.Create(
            legalName: cmd.CompanyName,
            tradeName: cmd.CompanyName,
            slug: slug,
            cnpj: cmd.Cnpj,
            createdBy: user.Id);
        await companies.AddAsync(company, ct);

        var membership = CompanyMembership.Create(user.Id, company.Id, CompanyRole.Owner);
        await memberships.AddAsync(membership, ct);

        var refreshToken = refreshTokens.Create();
        var session = Session.Create(user.Id, refreshTokens.Hash(refreshToken), DateTime.UtcNow.AddDays(7), null, null, company.Id);
        await sessions.AddAsync(session, ct);

        await uow.SaveChangesAsync(ct);

        var accessToken = accessTokens.CreateAccessToken(user.Id, user.Email, "owner", company.Id, false, session.Id);

        return Result.Success(new RegisterCompanyResponse(user.Id, user.Email, company.Id, company.Slug, accessToken, 900));
    }

    private static string Slugify(string value)
    {
        var normalized = value.Normalize(System.Text.NormalizationForm.FormD);
        var chars = normalized.Where(c => System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark)
            .ToArray();
        var slug = new string(chars).ToLowerInvariant();
        slug = System.Text.RegularExpressions.Regex.Replace(slug, "[^a-z0-9]+", "-").Trim('-');
        return slug;
    }
}
