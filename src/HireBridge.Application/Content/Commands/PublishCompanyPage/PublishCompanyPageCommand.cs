using HireBridge.Application.Common;
using HireBridge.Application.Companies.Abstractions;
using HireBridge.Application.Content.Abstractions;
using HireBridge.Domain.Common;
using HireBridge.Domain.Companies.Enums;
using MediatR;

namespace HireBridge.Application.Content.Commands.PublishCompanyPage;

public sealed record PublishCompanyPageCommand(Guid UserId, Guid CompanyId) : IRequest<Result<CompanyPageResponse>>;
public sealed record CompanyPageResponse(Guid Id, string Slug, string Status, DateTime? PublishedAt);

public sealed class PublishCompanyPageHandler(
    ICompanyPageRepository pages,
    IMembershipService memberships,
    IUnitOfWork uow)
    : IRequestHandler<PublishCompanyPageCommand, Result<CompanyPageResponse>>
{
    public async Task<Result<CompanyPageResponse>> Handle(PublishCompanyPageCommand cmd, CancellationToken ct)
    {
        await memberships.EnsureRoleAsync(cmd.UserId, cmd.CompanyId, CompanyRole.Admin, ct);
        var page = await pages.GetByCompanyAsync(cmd.CompanyId, ct);
        if (page is null) return Result.Failure<CompanyPageResponse>(Error.NotFound());

        page.Publish(DateTime.UtcNow);

        var nextVersion = await pages.NextVersionAsync(page.Id, ct);
        var snapshot = System.Text.Json.JsonSerializer.Serialize(new
        {
            page.Headline,
            page.Subheadline,
            page.About,
            page.Culture,
            benefits = page.BenefitsJson,
            sections = page.SectionsJson,
            theme = page.ThemeJson,
            seo = page.SeoJson,
            publishedAt = page.PublishedAt
        });
        await pages.AddVersionAsync(Domain.Content.PageVersion.Create(page.Id, nextVersion, snapshot, cmd.UserId), ct);

        await uow.SaveChangesAsync(ct);
        return Result.Success(new CompanyPageResponse(page.Id, page.Slug, "published", page.PublishedAt));
    }
}
