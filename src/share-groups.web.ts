import { printStyles } from './group-plan.ts';

export const copyLabel = 'Copy';
export const copied = 'Copied. Check who can see it before you paste.';
export const copyHelp = 'This browser blocked copying. Select the text below, or choose Print.';
export const printHelp = 'This browser could not open its print window. Choose Copy instead.';

const id = 'sprout-groups';

/**
 * Keep a plain print page beside the app while the groups or a report are open. The Print button and the
 * browser's own print command then give the same page. It stays hidden on screen and from
 * screen readers. Pass null to remove it.
 */
export function preparePrint(html: string | null) {
  const page = document.getElementById(id);
  if (html === null) {
    page?.remove();
    document.getElementById(id + '-style')?.remove();
    return;
  }
  if (page) { page.innerHTML = html; return; }
  const style = document.createElement('style');
  style.id = id + '-style';
  style.textContent = `#${id}{display:none}@page{margin:15mm}@media print{html,body{height:auto!important;overflow:visible!important;background:#fff!important}`
    + `body>*:not(#${id}){display:none!important}#${id}{display:block}${printStyles('#' + id)}}`;
  const next = document.createElement('main');
  next.id = id;
  next.innerHTML = html;
  document.head.append(style);
  document.body.append(next);
}

export async function copyPage(text: string, _title: string) {
  await navigator.clipboard.writeText(text);
}

export async function printPage(html: string, _title: string) {
  preparePrint(html);
  window.print();
}
