using FluentValidation;
using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using HireBridge.Domain.Content;
using MediatR;

namespace HireBridge.Application.Content.Commands.UpsertCompanyPage;

public sealed record UpsertCompanyPageCommand(
    Guid UserId,
    Guid CompanyId,
    string? Headline,
    string? Subheadline,
    string? About,
    string? Culture,
    string BenefitsJson,
    string SectionsJson,
    string ThemeJson,
    string SeoJson) : IRequest<Result<CompanyPageResponse>>;

public sealed record CompanyPageResponse(Guid Id, string Slug, string Status, DateTime? PublishedAt);

public sealed class UpsertCompanyPageValidator : AbstractValidator<UpsertCompanyPageCommand>
{
    public UpsertCompanyPageValidator()
    {
        RuleFor(x => x.BenefitsJson).Must(BeValidJsonArray).When(x => !string.IsNullOrWhiteSpace(x.BenefitsJson));
        RuleFor(x => x.SectionsJson).Must(BeValidJsonArray).When(x => !string.IsNullOrWhiteSpace(x.SectionsJson));
        RuleFor(x => x.ThemeJson).Must(BeValidJsonObject).When(x => !string.IsNullOrWhiteSpace(x.ThemeJson));
        RuleFor(x => x.SeoJson).Must(BeValidJsonObject).When(x => !string.IsNullOrWhiteSpace(x.SeoJson));
    }

    private static bool BeValidJsonArray(string s)
    {
        try { using var d = System.Text.Json.JsonDocument.Parse(s); return d.RootElement.ValueKind == System.Text.Json.JsonValueKind.Array; }
        catch { return false; }
    }
    private static bool BeValidJsonObject(string s)
    {
        try { using var d = System.Text.Json.JsonDocument.Parse(s); return d.RootElement.ValueKind == System.Text.Json.JsonValueKind.Object; }
        catch { return false; }
    }
}

public sealed class UpsertCompanyPageHandler(
    ICompanyPageRepository pages,
    ICompanyRepository companies,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<UpsertCompanyPageCommand, Result<CompanyPageResponse>>
{
    public async Task<Result<CompanyPageResponse>> Handle(UpsertCompanyPageCommand cmd, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);

        var company = await companies.GetByIdAsync(cmd.CompanyId, ct);
        if (company is null) return Result.Failure<CompanyPageResponse>(Error.NotFound());

        var page = await pages.GetByCompanyAsync(cmd.CompanyId, ct);
        if (page is null)
        {
            page = CompanyPage.Create(cmd.CompanyId, company.Slug);
            await pages.AddAsync(page, ct);
        }

        page.UpdateContent(cmd.Headline, cmd.Subheadline, cmd.About, cmd.Culture,
            cmd.BenefitsJson, cmd.SectionsJson, cmd.ThemeJson, cmd.SeoJson);

        await uow.SaveChangesAsync(ct);
        return Result.Success(new CompanyPageResponse(page.Id, page.Slug, page.Status.ToString().ToLowerInvariant(), page.PublishedAt));
    }
}
