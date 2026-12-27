import {briefCopy} from '../content/site/brief-copy.mjs';

const fields = [
  ['name', 100, 'name'], ['email', 160, 'email'], ['company', 140, 'organization'],
  ['country', 100], ['product', 120], ['quantity', 80], ['message', 1500]
];
const required = new Set(['company', 'product', 'quantity', 'message']);

export function contactPage(l, c, hero, portrait, privacyPath, faq, lisa, phoneLabel) {
  const t = briefCopy[l];
  const inputs = fields.map(([key, limit, autofill], i) => {
    const attrs = `name="${key}" maxlength="${limit}" ${required.has(key) ? 'required' : ''}`;
    const control = key === 'message' ? `<textarea ${attrs}></textarea>`
      : `<input ${attrs} type="${key === 'email' ? 'email' : 'text'}" autocomplete="${autofill || 'off'}">`;
    return `<label class="form-field ${key === 'message' ? 'wide' : ''}"><span>${key === 'product' ? t.modelLabel : c.fields[i]} <em>${required.has(key) ? '* ' + c.required : c.optional}</em></span>${control}</label>`;
  }).join('');
  return hero(l, t.title, t.intro, c.project) + `
    <section id="inquiry" class="section wrap contact-layout">
      <div class="contact-details">${portrait}<h2>Lisa Li</h2><p>VP of Business · iSoud</p>
        <p>${c.fitNote}</p><a href="tel:${lisa.phone}" dir="ltr">${phoneLabel} · ${lisa.phoneDisplay}</a>
      </div>
      <div>
        <noscript><p>${t.nojs}</p></noscript>
        <form id="project-form" method="post" hidden>
          <div class="form-grid">
            <label class="form-field wide"><span>${t.typeLabel}</span>
              <select name="projectType">${Object.entries(t.types).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select>
            </label>
            ${inputs}
          </div>
          <p class="small muted">${c.privacy} <a href="${privacyPath}">${c.legal} ↗</a></p>
          <button class="btn" type="submit">${t.generate}</button>
        </form>
        <section id="email-draft" hidden aria-labelledby="draft-heading">
          <h2 id="draft-heading" tabindex="-1">${t.ready}</h2>
          <p>${t.recipient} · <bdi id="draft-address"></bdi></p>
          <p>${t.subject} · <bdi id="draft-subject"></bdi></p>
          <label class="form-field"><span>${t.body}</span><textarea dir="auto" rows="11" id="draft-body" readonly></textarea></label>
          <div class="form-actions"><button class="btn" type="button" id="copy-draft">${t.copy}</button>
          <a class="text-link" id="email-brief">${t.open} ↗</a></div>
          <p id="form-status" role="status" aria-live="polite"></p>
          <a class="small" id="brief-whatsapp">WhatsApp ↗</a>
        </section>
        <script type="application/json" id="form-messages">${JSON.stringify(t).replaceAll('<', '\\u003c')}</script>
      </div>
    </section>` + faq(l);
}
