using HireBridge.Application.Resumes.Common;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace HireBridge.Infrastructure.Documents;

/// <summary>
/// Gera PDF ATS-safe com QuestPDF: uma coluna, sem tabelas/imagens, texto selecionável,
/// headings padrão, fonte Inter, margens adequadas.
/// </summary>
public sealed class QuestPdfResumeRenderer
{
    public byte[] Render(ResumeContent content, string template = "classic")
    {
        QuestPDF.Settings.License = LicenseType.Community;

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(2, Unit.Centimetre);
                page.DefaultTextStyle(x => x.FontSize(10).FontFamily("Inter").FontColor(Colors.Black));

                page.Header().Element(ComposeHeader(content));
                page.Content().Element(ComposeContent(content));
                page.Footer().AlignCenter().Text(t =>
                {
                    t.CurrentPageNumber();
                    t.Span(" / ");
                    t.TotalPages();
                });
            });
        }).GeneratePdf();
    }

    private static Action<IContainer> ComposeHeader(ResumeContent content) => container =>
    {
        container.Column(col =>
        {
            col.Item().Text(content.Header.FullName ?? "").FontSize(18).Bold();
            if (!string.IsNullOrWhiteSpace(content.Header.Headline))
                col.Item().Text(content.Header.Headline).FontSize(11).FontColor(Colors.Grey.Darken2);

            var contactParts = new List<string>();
            if (!string.IsNullOrWhiteSpace(content.Header.Email)) contactParts.Add(content.Header.Email);
            if (!string.IsNullOrWhiteSpace(content.Header.Phone)) contactParts.Add(content.Header.Phone);
            if (!string.IsNullOrWhiteSpace(content.Header.City)) contactParts.Add($"{content.Header.City}{(string.IsNullOrWhiteSpace(content.Header.State) ? "" : $", {content.Header.State}")}");
            if (!string.IsNullOrWhiteSpace(content.Header.LinkedinUrl)) contactParts.Add(content.Header.LinkedinUrl);
            if (!string.IsNullOrWhiteSpace(content.Header.GithubUrl)) contactParts.Add(content.Header.GithubUrl);

            if (contactParts.Count > 0)
                col.Item().Text(string.Join(" · ", contactParts)).FontSize(9).FontColor(Colors.Grey.Darken1);

            col.Item().PaddingTop(4).LineHorizontal(1).LineColor(Colors.Black);
        });
    };

    private static Action<IContainer> ComposeContent(ResumeContent content) => container =>
    {
        container.PaddingTop(8).Column(col =>
        {
            col.Spacing(8);

            if (!string.IsNullOrWhiteSpace(content.Summary))
            {
                col.Item().Element(Section("RESUMO"));
                col.Item().Text(content.Summary).FontSize(10);
            }

            if (content.Experiences.Count > 0)
            {
                col.Item().Element(Section("EXPERIÊNCIA"));
                foreach (var exp in content.Experiences.OrderBy(e => e.SortOrder).ThenByDescending(e => e.StartDate))
                {
                    col.Item().Column(c =>
                    {
                        c.Item().Row(row =>
                        {
                            row.RelativeItem().Text($"{exp.Title} · {exp.CompanyName}").FontSize(10).Bold();
                            var period = exp.IsCurrent ? $"{FormatMonth(exp.StartDate)} – Atual" : $"{FormatMonth(exp.StartDate)} – {FormatMonth(exp.EndDate)}";
                            row.ConstantItem(90).AlignRight().Text(period).FontSize(9).FontColor(Colors.Grey.Darken1);
                        });
                        if (!string.IsNullOrWhiteSpace(exp.Location))
                            c.Item().Text($"{exp.Location}{(string.IsNullOrWhiteSpace(exp.WorkModel) ? "" : $" · {exp.WorkModel}")}").FontSize(9).FontColor(Colors.Grey.Darken1);
                        if (!string.IsNullOrWhiteSpace(exp.Description))
                            c.Item().PaddingTop(2).Text(exp.Description).FontSize(10);
                        foreach (var ach in exp.Achievements)
                            c.Item().PaddingLeft(8).Text($"• {ach}").FontSize(10);
                    });
                }
            }

            if (content.Education.Count > 0)
            {
                col.Item().Element(Section("FORMAÇÃO"));
                foreach (var edu in content.Education.OrderByDescending(e => e.EndYear))
                {
                    col.Item().Row(row =>
                    {
                        row.RelativeItem().Text($"{edu.Degree} · {edu.Institution}").FontSize(10);
                        var period = $"{edu.StartYear?.ToString() ?? ""} – {edu.EndYear?.ToString() ?? "Atual"}";
                        row.ConstantItem(90).AlignRight().Text(period).FontSize(9).FontColor(Colors.Grey.Darken1);
                    });
                }
            }

            if (content.Skills.Count > 0)
            {
                col.Item().Element(Section("SKILLS"));
                col.Item().Text(string.Join(", ", content.Skills.Select(s => s.Name))).FontSize(10);
            }

            if (content.Languages.Count > 0)
            {
                col.Item().Element(Section("IDIOMAS"));
                col.Item().Text(string.Join(" · ", content.Languages.Select(l => $"{l.Language} ({l.Proficiency})"))).FontSize(10);
            }

            if (content.Certifications.Count > 0)
            {
                col.Item().Element(Section("CERTIFICAÇÕES"));
                foreach (var cert in content.Certifications)
                    col.Item().Text($"• {cert.Name}{(string.IsNullOrWhiteSpace(cert.Issuer) ? "" : $" — {cert.Issuer}")}{(string.IsNullOrWhiteSpace(cert.IssueDate) ? "" : $" ({cert.IssueDate})")}").FontSize(10);
            }

            if (content.Projects.Count > 0)
            {
                col.Item().Element(Section("PROJETOS"));
                foreach (var proj in content.Projects)
                {
                    col.Item().Text($"{proj.Name}").FontSize(10).Bold();
                    if (!string.IsNullOrWhiteSpace(proj.Description)) col.Item().Text(proj.Description).FontSize(10);
                    if (proj.Stack.Count > 0) col.Item().Text($"Stack: {string.Join(", ", proj.Stack)}").FontSize(9).FontColor(Colors.Grey.Darken1);
                }
            }
        });
    };

    private static Func<IContainer, IContainer> Section(string title) => container =>
    {
        container.PaddingBottom(2).BorderBottom(1).BorderColor(Colors.Grey.Lighten2)
            .Text(text => text.Span(title).FontSize(11).Bold());
        return container;
    };

    private static string FormatMonth(string? yyyyMm)
    {
        if (string.IsNullOrWhiteSpace(yyyyMm)) return "";
        var parts = yyyyMm.Split('-');
        if (parts.Length < 2) return yyyyMm;
        var months = new[] { "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez" };
        if (int.TryParse(parts[1], out var m) && m >= 1 && m <= 12) return $"{months[m - 1]}/{parts[0]}";
        return yyyyMm;
    }
}
