// Lista padronizada de profissões. "conselho" indica o órgão de registro (null = sem conselho obrigatório).

export type Profissao = { id: string; nome: string; area: string; conselho: string | null };

export const PROFISSOES: Profissao[] = [
  // Saúde mental
  { id: "psicologo", nome: "Psicólogo(a)", area: "Saúde mental", conselho: "CRP" },
  { id: "neuropsicologo", nome: "Neuropsicólogo(a)", area: "Saúde mental", conselho: "CRP" },
  { id: "psiquiatra", nome: "Médico(a) psiquiatra", area: "Saúde mental", conselho: "CRM" },
  { id: "psicanalista", nome: "Psicanalista", area: "Saúde mental", conselho: null },
  { id: "psicopedagogo", nome: "Psicopedagogo(a)", area: "Saúde mental", conselho: null },
  { id: "assistente_social", nome: "Assistente social", area: "Saúde mental", conselho: "CRESS" },

  // Medicina e enfermagem
  { id: "medico", nome: "Médico(a) – outras especialidades", area: "Medicina e enfermagem", conselho: "CRM" },
  { id: "enfermeiro", nome: "Enfermeiro(a)", area: "Medicina e enfermagem", conselho: "COREN" },
  { id: "dentista", nome: "Cirurgião(ã)-dentista", area: "Medicina e enfermagem", conselho: "CRO" },
  { id: "farmaceutico", nome: "Farmacêutico(a)", area: "Medicina e enfermagem", conselho: "CRF" },
  { id: "biomedico", nome: "Biomédico(a)", area: "Medicina e enfermagem", conselho: "CRBM" },

  // Reabilitação
  { id: "fisioterapeuta", nome: "Fisioterapeuta", area: "Reabilitação", conselho: "CREFITO" },
  { id: "terapeuta_ocupacional", nome: "Terapeuta ocupacional", area: "Reabilitação", conselho: "CREFITO" },
  { id: "fonoaudiologo", nome: "Fonoaudiólogo(a)", area: "Reabilitação", conselho: "CRFa" },
  { id: "educador_fisico", nome: "Profissional de educação física", area: "Reabilitação", conselho: "CREF" },

  // Nutrição
  { id: "nutricionista", nome: "Nutricionista", area: "Nutrição", conselho: "CRN" },

  // Terapias integrativas
  { id: "acupunturista", nome: "Acupunturista", area: "Terapias integrativas", conselho: null },
  { id: "arteterapeuta", nome: "Arteterapeuta", area: "Terapias integrativas", conselho: null },
  { id: "musicoterapeuta", nome: "Musicoterapeuta", area: "Terapias integrativas", conselho: null },
  { id: "massoterapeuta", nome: "Massoterapeuta", area: "Terapias integrativas", conselho: null },
  { id: "terapeuta_integrativo", nome: "Terapeuta holístico / integrativo", area: "Terapias integrativas", conselho: null },
  { id: "doula", nome: "Doula", area: "Terapias integrativas", conselho: null },
];

export const AREAS = Array.from(new Set(PROFISSOES.map((p) => p.area)));

export const UFS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA",
  "PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];
