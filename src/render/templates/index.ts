import type { TemplateId } from '../types';
import { broadsheet } from './broadsheet';
import type { Template } from './common';
import { frontPage } from './frontPage';
import { society } from './society';
import { strip } from './strip';

export type { Template };
export const TEMPLATES: Template[] = [frontPage, strip, broadsheet, society];

export function getTemplate(id: TemplateId): Template {
  return TEMPLATES.find((t) => t.id === id) ?? frontPage;
}
