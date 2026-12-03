// Dados baseados no mapa oficial da infraestrutura do UniLaSalle Lucas do Rio Verde.
// Posições (x, y, w, h) formam um esquema visual 900x600, com o norte para cima.
const CATEGORIAS = {
  b1: { nome: "Bloco 1", cor: "#2e9e4f" },
  b2: { nome: "Bloco 2", cor: "#b89b00" },
  b3: { nome: "Bloco 3", cor: "#1c9bc9" },
  b4: { nome: "Bloco 4", cor: "#e8802a" },
  b5: { nome: "Bloco 5", cor: "#e0524a" },
  infra: { nome: "Áreas externas", cor: "#6b7280" }
};

const LOCAIS = [
  { id: "bloco1", nome: "Bloco 1", cat: "b1", x: 300, y: 190, w: 200, h: 90,
    desc: "Bloco administrativo e de atendimento ao acadêmico, com biblioteca, reitoria, secretaria e centro de convivência.",
    andares: [
      { nome: "Térreo", itens: ["Recepção", "Biblioteca", "Internacionalização/Mobilidade", "Sala Google", "GPSATI / INOVA", "Laboratórios de Informática"] },
      { nome: "1º piso", itens: [
        "Reitoria", "Serviço de Atendimento ao Acadêmico (SAA): Secretaria e Tesouraria", "Sala de Reuniões",
        "Auditório São João Batista de La Salle", "Central de Apoio ao Acadêmico (CAA)", "Núcleo de Assessoria Pedagógica (NAP)",
        "Núcleo de Pesquisa e Pós-Graduação (NPPG)", "Núcleo de Estágios e Trabalho (NET)", "Serviço de Relacionamento com o Mercado (SRM)",
        "Pró-Reitoria Administrativa", "Pró-Reitoria Acadêmica", "Recursos Humanos (RH)",
        "Assessoria de Comunicação e Marketing (ACM) e Ouvidoria Institucional", "Núcleo de Tecnologia da Informação (NTI)",
        "Infraestrutura, Patrimônio, Compras e Logística", "Coordenações de Cursos de Graduação"] }
    ] },
  { id: "bloco2", nome: "Bloco 2", cat: "b2", x: 520, y: 190, w: 200, h: 80,
    desc: "Laboratórios de ciências e do curso de Agronomia, e o centro de convivência com cantina, copiadora e LaSalle Store.",
    andares: [
      { nome: "Térreo", itens: [
        "Laboratório de Físico-Química", "Laboratório de Bromatologia", "Laboratório de Apoio/Solos", "Laboratório de Microscopia",
        "Sala de Recepção de Amostras", "Sala Administrativa de Laboratórios", "Laboratório de Anatomia Animal", "Laboratório de Entomologia",
        "Laboratório de Análise de Sementes", "Sala de Preparo e Processamento de Amostras", "Núcleo de Práticas Jurídicas e Tribunal do Júri"] },
      { nome: "Centro de Convivência", itens: ["Cantina", "Copiadora", "LaSalle Store"] }
    ] },
  { id: "bloco3", nome: "Bloco 3", cat: "b3", x: 60, y: 110, w: 220, h: 90,
    desc: "Núcleos de extensão e apoio, laboratórios de saúde, salas de aula, rádio e podcast.",
    andares: [
      { nome: "Térreo", itens: [
        "Pastoral Universitária", "Setor de Atividades Comunitárias e Voluntariado (SACV)", "Núcleo de Extensão (NEX)", "Coordenação Polo EAD",
        "Oratório", "Global Drones", "Rádio Universitária", "Sala de Descompressão (Funcionários)", "Sala de Dança", "Laboratório de Anatomia",
        "Sala de Apoio", "Sala de Aula", "Sala Altíssia / Núcleo de Arte e Cultura (NAC)",
        "Serviço Escola de Psicologia (SEP) e Serviço de Apoio Psicopedagógico (SAP)"] },
      { nome: "1º piso", itens: ["Salas de Aula", "PodCast Papo Grosso"] }
    ] },
  { id: "bloco4", nome: "Bloco 4", cat: "b4", x: 420, y: 90, w: 260, h: 70,
    desc: "Salas de aula, laboratórios de desenho, física, enfermagem, informática e redes, auditório e núcleos de apoio.",
    andares: [
      { nome: "Térreo", itens: [
        "Sala dos Professores", "Auditório Ir. Nelso A. Bordignon", "Arquivo Central", "Laboratório de Desenho Técnico",
        "Salas de Aula", "Laboratório de Física", "Laboratório de Enfermagem"] },
      { nome: "1º piso", itens: ["Núcleo de Apoio Fiscal e Contábil (NAF)", "Laboratório de Informática", "Laboratório de Redes GTI", "Salas de Aula"] },
      { nome: "2º piso", itens: ["Salas de Aula", "Salas de Pós-Graduação"] }
    ] },
  { id: "bloco5", nome: "Bloco 5", cat: "b5", x: 740, y: 130, w: 120, h: 80,
    desc: "Laboratórios das Engenharias e Arquitetura.",
    andares: [
      { nome: "Térreo", itens: [
        "Laboratório de Materiais de Construção", "Laboratório de Concreto", "Laboratório de Maquetaria",
        "Laboratório de Mecânica dos Solos, Topografia e Geotecnia", "Núcleo de Arquitetura e Engenharia (NAE)"] }
    ] },
  { id: "lago", nome: "Lazer / Estar / Lago", cat: "infra", x: 300, y: 115, w: 100, h: 55,
    desc: "Área de lazer e convivência ao ar livre, ao lado do lago.", andares: [] },
  { id: "estufa", nome: "Estufa", cat: "infra", x: 740, y: 300, w: 100, h: 60,
    desc: "Estrutura de apoio às atividades práticas de Agronomia.", andares: [] },
  { id: "emerg1", nome: "Ponto de Encontro de Emergência 1", cat: "infra", x: 300, y: 295, w: 130, h: 36,
    desc: "Local de concentração em caso de emergência.", andares: [] },
  { id: "emerg2", nome: "Ponto de Encontro de Emergência 2", cat: "infra", x: 600, y: 295, w: 130, h: 36,
    desc: "Local de concentração em caso de emergência.", andares: [] },
  { id: "estac", nome: "Estacionamento", cat: "infra", x: 120, y: 350, w: 420, h: 200,
    desc: "Estacionamento para acadêmicos, colaboradores e visitantes. Saída de veículos pelo lado norte-oeste.", andares: [] },
  { id: "guarita", nome: "Guarita / Acesso Principal", cat: "infra", x: 30, y: 500, w: 100, h: 50,
    desc: "Acesso principal ao campus.", andares: [] }
];
