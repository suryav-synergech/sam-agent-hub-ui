import { Component, ViewEncapsulation, computed, input } from '@angular/core';
import { marked } from 'marked';

/**
 * Renders markdown as HTML. Output goes through [innerHTML], so Angular's
 * built-in sanitizer strips scripts and unsafe attributes.
 */
@Component({
  selector: 'app-markdown-preview',
  encapsulation: ViewEncapsulation.None,
  template: `<div class="md" [innerHTML]="html()"></div>`,
  styles: `
    .md { line-height: 1.6; overflow-wrap: anywhere; }
    .md h1 { font-size: 1.5rem; margin: 0 0 .75rem; color: var(--color-primary-dark); }
    .md h2 { font-size: 1.2rem; margin: 1.5rem 0 .5rem; padding-bottom: .25rem; border-bottom: 1px solid var(--color-border); }
    .md h3 { font-size: 1.05rem; margin: 1.1rem 0 .4rem; }
    .md p, .md ul, .md ol, .md blockquote, .md table, .md pre { margin: 0 0 .85rem; }
    .md ul, .md ol { padding-left: 1.4rem; }
    .md li { margin: .2rem 0; }
    .md code { font-family: var(--font-mono); font-size: .85em; padding: .1rem .35rem; border-radius: 4px; background: var(--color-primary-soft); }
    .md pre { overflow-x: auto; padding: .85rem 1rem; border-radius: var(--radius-sm); background: var(--color-code-bg); color: var(--color-code-text); }
    .md pre code { padding: 0; background: none; color: inherit; }
    .md blockquote { padding: .1rem 1rem; border-left: 4px solid var(--color-accent); color: var(--color-muted); background: var(--color-bg); }
    .md table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; }
    .md th, .md td { padding: .45rem .7rem; border: 1px solid var(--color-border); font-size: .9rem; }
    .md th { background: var(--color-primary-soft); }
    .md hr { border: 0; border-top: 1px solid var(--color-border); margin: 1.25rem 0; }
  `,
})
export class MarkdownPreview {
  readonly source = input.required<string>();

  protected readonly html = computed(() => marked.parse(withVisibleFrontMatter(this.source()), { async: false, gfm: true }));
}

/** SKILL.md files start with YAML front matter; show it as a code block instead of losing it. */
function withVisibleFrontMatter(md: string): string {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(md);
  return m ? '```yaml\n' + m[1] + '\n```\n\n' + md.slice(m[0].length) : md;
}
