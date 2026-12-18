using DocumentFormat.OpenXml;
using DocumentFormat.OpenXml.Packaging;
using DocumentFormat.OpenXml.Wordprocessing;
using HireBridge.Application.Resumes.Common;

namespace HireBridge.Infrastructure.Documents;

/// <summary>
/// Gera DOCX ATS-safe com OpenXML: estilos padrão, uma coluna, sem tabelas/imagens.
/// </summary>
public sealed class OpenXmlResumeRenderer
{
    public byte[] Render(ResumeContent content, string template = "classic")
    {
        using var ms = new MemoryStream();
        using (var doc = WordprocessingDocument.Create(ms, WordprocessingDocumentType.Document))
        {
            var main = doc.AddMainDocumentPart();
            main.Document = new Document(new Body());
            var body = main.Document.Body!;

            // Header
            body.Append(CreateParagraph(content.Header.FullName ?? "", 32, bold: true));
            if (!string.IsNullOrWhiteSpace(content.Header.Headline))
                body.Append(CreateParagraph(content.Header.Headline, 22, color: "444444"));

            var contactParts = new List<string>();
            if (!string.IsNullOrWhiteSpace(content.Header.Email)) contactParts.Add(content.Header.Email);
            if (!string.IsNullOrWhiteSpace(content.Header.Phone)) contactParts.Add(content.Header.Phone);
            if (!string.IsNullOrWhiteSpace(content.Header.City)) contactParts.Add($"{content.Header.City}{(string.IsNullOrWhiteSpace(content.Header.State) ? "" : $", {content.Header.State}")}");
            if (!string.IsNullOrWhiteSpace(content.Header.LinkedinUrl)) contactParts.Add(content.Header.LinkedinUrl);
            if (!string.IsNullOrWhiteSpace(content.Header.GithubUrl)) contactParts.Add(content.Header.GithubUrl);
            if (contactParts.Count > 0)
                body.Append(CreateParagraph(string.Join(" · ", contactParts), 18, color: "555555"));

            // Summary
            if (!string.IsNullOrWhiteSpace(content.Summary))
            {
                body.Append(CreateHeading("RESUMO"));
                body.Append(CreateParagraph(content.Summary, 20));
            }

            // Experiences
            if (content.Experiences.Count > 0)
            {
                body.Append(CreateHeading("EXPERIÊNCIA"));
                foreach (var exp in content.Experiences.OrderBy(e => e.SortOrder).ThenByDescending(e => e.StartDate))
                {
                    var period = exp.IsCurrent ? $"{exp.StartDate} – Atual" : $"{exp.StartDate} – {exp.EndDate}";
                    body.Append(CreateParagraph($"{exp.Title} · {exp.CompanyName}  ({period})", 20, bold: true));
                    if (!string.IsNullOrWhiteSpace(exp.Description))
                        body.Append(CreateParagraph(exp.Description, 20));
                    foreach (var ach in exp.Achievements)
                        body.Append(CreateParagraph($"• {ach}", 20));
                }
            }

            // Education
            if (content.Education.Count > 0)
            {
                body.Append(CreateHeading("FORMAÇÃO"));
                foreach (var edu in content.Education.OrderByDescending(e => e.EndYear))
                    body.Append(CreateParagraph($"{edu.Degree} · {edu.Institution} ({edu.StartYear} – {edu.EndYear})", 20));
            }

            // Skills
            if (content.Skills.Count > 0)
            {
                body.Append(CreateHeading("SKILLS"));
                body.Append(CreateParagraph(string.Join(", ", content.Skills.Select(s => s.Name)), 20));
            }

            // Languages
            if (content.Languages.Count > 0)
            {
                body.Append(CreateHeading("IDIOMAS"));
                body.Append(CreateParagraph(string.Join(" · ", content.Languages.Select(l => $"{l.Language} ({l.Proficiency})")), 20));
            }

            main.Document.Save();
        }
        return ms.ToArray();
    }

    private static Paragraph CreateParagraph(string text, int fontSizeHalfPoints, bool bold = false, string? color = null)
    {
        var runProps = new RunProperties();
        if (bold) runProps.Append(new Bold());
        if (color is not null) runProps.Append(new Color { Val = color });
        runProps.Append(new FontSize { Val = fontSizeHalfPoints.ToString() });
        runProps.Append(new RunFonts { Ascii = "Inter", HighAnsi = "Inter" });

        var run = new Run(runProps, new Text(text) { Space = SpaceProcessingModeValues.Preserve });
        return new Paragraph(run);
    }

    private static Paragraph CreateHeading(string text)
    {
        var runProps = new RunProperties(new Bold(), new FontSize { Val = "22" }, new RunFonts { Ascii = "Inter", HighAnsi = "Inter" });
        var run = new Run(runProps, new Text(text));
        var paragraph = new Paragraph(run);
        paragraph.ParagraphProperties = new ParagraphProperties(new SpacingBetweenLines { Before = "200", After = "60" }, new BottomBorder { Val = BorderValues.Single, Size = 4, Color = "CCCCCC" });
        return paragraph;
    }
}
