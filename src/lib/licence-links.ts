/* Enlace a la licencia en los créditos de las páginas Markdown. Plugin de hast para Sätteri, como photo-rows.ts.
   La línea bajo cada foto enlaza entera a la ficha de la foto; la licencia pasa a enlazar a su texto:

     *[Autor · Wikimedia Commons · CC BY-SA 4.0](ficha)*
       ──▶  <em><a href="ficha">Autor · Wikimedia Commons</a> · <a href="licencia">CC BY-SA 4.0</a></em>

   Los archivos Markdown no cambian. */
import type { Element, ElementContent } from 'hast';
import type { HastPluginDefinition } from 'satteri';
import { licenceUrl } from './credits';

const SEPARATOR = ' · ';

const link = (href: string, text: string): Element =>
  ({ type: 'element', tagName: 'a', properties: { href }, children: [{ type: 'text', value: text }] });

export const licenceLinks: HastPluginDefinition = {
  name: 'licence-links',
  element: {
    filter: ['em'],
    visit(em, ctx) {
      /* Solo un crédito: <em> con un único enlace de texto "… · licencia". */
      const [a] = em.children;
      if (em.children.length !== 1 || a.type !== 'element' || a.tagName !== 'a') {
        return;
      }

      const parts = ctx.textContent(a).split(SEPARATOR);
      const licence = parts.pop()!;
      const deed = licenceUrl(licence);
      if (parts.length === 0 || !deed) {
        return;
      }

      const source = link(String(a.properties.href), parts.join(SEPARATOR));
      const children: ElementContent[] = [source, { type: 'text', value: SEPARATOR }, link(deed, licence)];
      ctx.replaceNode(em, { ...em, children } as Element);
    },
  },
};
