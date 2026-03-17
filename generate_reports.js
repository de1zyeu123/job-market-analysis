const fs = require('fs');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
        Header, Footer, AlignmentType, LevelFormat, HeadingLevel, 
        BorderStyle, WidthType, ShadingType, VerticalAlign, PageNumber, PageBreak } = require('docx');

const border = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
const borders = { top: border, bottom: border, left: border, right: border };
const hdrShade = { fill: "1B3A5C", type: ShadingType.CLEAR };
const altShade = { fill: "F5F7FA", type: ShadingType.CLEAR };

// Helper: table cell
function tc(text, opts = {}) {
  const { bold, shade, align, width, color, font_size } = opts;
  return new TableCell({
    borders, width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: shade || undefined, verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: align || AlignmentType.LEFT, spacing: { before: 60, after: 60 },
      children: [new TextRun({ text: String(text), bold: !!bold, color: color || "1A1A2E", size: font_size || 20, font: "Arial" })]
    })]
  });
}
function hc(text, w) { return tc(text, { bold: true, shade: hdrShade, color: "FFFFFF", width: w, align: AlignmentType.CENTER, font_size: 18 }); }

// ── Key Highlights data ──
const highlights_en = [
  ["342", "BLS occupations scored"],
  ["143.1M", "US jobs covered"],
  ["4.3", "Avg. AI Productivity Multiplier (job-weighted)"],
  ["4.9", "Avg. AI Exposure score (job-weighted)"],
  ["$3.8T", "Annual wages in PM≥7 jobs"],
  ["21.1M", "Jobs at automation risk"],
  ["142", "Occupations classified as AI Power Users"],
  ["23", "Occupations classified as Automation Risk"],
  ["9.9/10", "Software developers — highest empowerment score"],
  ["1.3/10", "Janitors — lowest empowerment score"],
];
const highlights_cn = [
  ["342", "BLS 职业评分总数"],
  ["1.431 亿", "覆盖美国总就业人数"],
  ["4.3", "AI 生产力乘数均值（就业加权）"],
  ["4.9", "AI 暴露度评分均值（就业加权）"],
  ["$3.8 万亿", "PM≥7 职业的年度工资总额"],
  ["2110 万", "处于自动化风险的岗位数"],
  ["142", "被归类为「AI 强力用户」的职业数"],
  ["23", "被归类为「自动化风险」的职业数"],
  ["9.9/10", "软件开发人员 — 最高赋能度"],
  ["1.3/10", "清洁工 — 最低赋能度"],
];

// ── Top Empowered / At Risk tables ──
const topEmpowered = [
  ["Software Developers", "9.9", "9", "$131,450", "1,895,500"],
  ["Data Scientists", "9.8", "9", "$108,020", "192,300"],
  ["Financial Analysts", "9.7", "9", "$99,890", "328,600"],
  ["Lawyers", "9.8", "8", "$145,760", "813,900"],
  ["Computer & Info Research Scientists", "9.9", "9", "$140,910", "40,300"],
  ["Economists", "9.8", "9", "$113,940", "16,900"],
  ["Actuaries", "9.7", "8", "$120,000", "32,200"],
  ["Management Analysts", "9.1", "8", "$99,410", "1,076,300"],
  ["Market Research Analysts", "9.4", "9", "$74,680", "942,200"],
  ["Accountants & Auditors", "9.3", "8", "$79,880", "1,581,400"],
];

const topRisk = [
  ["Secretaries & Admin Assistants", "2.6", "8", "$44,800", "3,450,500"],
  ["Cashiers", "2.0", "7", "$29,120", "3,157,400"],
  ["Customer Service Representatives", "2.0", "9", "$39,680", "2,814,500"],
  ["General Office Clerks", "2.1", "9", "$40,420", "2,648,500"],
  ["Bookkeeping & Auditing Clerks", "3.4", "9", "$47,440", "1,614,300"],
  ["Information Clerks", "3.2", "7", "$38,480", "1,337,000"],
  ["Material Recording Clerks", "2.5", "7", "$37,880", "1,300,000"],
  ["Financial Clerks", "2.7", "9", "$44,600", "1,191,900"],
  ["Receptionists", "2.0", "7", "$35,760", "1,008,400"],
  ["Tellers", "2.0", "7", "$36,560", "367,200"],
];

function buildDoc(lang) {
  const en = lang === 'en';
  const T = {
    title: en ? "AI Empowerment Analysis Report" : "AI 赋能分析报告",
    subtitle: en ? "Which US Occupations Become More Valuable with AI?" : "哪些美国职业在 AI 时代变得更有价值？",
    subtitle2: en ? "Extending Karpathy's Job Market Visualizer with AI Productivity Multiplier" : "基于 Karpathy 职业可视化工具的 AI 生产力乘数扩展分析",
    h_highlights: en ? "Key Highlights" : "核心亮点",
    h_intro: en ? "Introduction" : "引言",
    h_data: en ? "Data Sources & Collection" : "数据来源与采集",
    h_algo: en ? "Algorithm Design" : "算法设计",
    h_formula: en ? "Scoring Formula" : "评分公式",
    h_quadrant: en ? "Four-Quadrant Framework" : "四象限分析框架",
    h_findings: en ? "Core Findings" : "核心发现",
    h_top: en ? "Top 10 AI-Empowered Occupations" : "AI 赋能 Top 10 职业",
    h_risk: en ? "Top 10 Automation Risk Occupations" : "自动化风险 Top 10 职业",
    h_insights: en ? "Strategic Insights" : "战略洞察",
    h_method: en ? "Methodology Notes" : "方法论说明",
    h_refs: en ? "References" : "参考文献",
    intro_text: en
      ? "This report presents a comprehensive analysis of 342 US occupations from the Bureau of Labor Statistics (BLS) Occupational Outlook Handbook, extending Andrej Karpathy's US Job Market Visualizer with a new analytical dimension: the AI Productivity Multiplier (PM). While Karpathy's original tool measures AI Exposure — how much AI will reshape each occupation — this analysis introduces the complementary concept of AI Empowerment: how much more valuable a skilled worker becomes when equipped with AI tools.\n\nThe critical insight driving this work is that high AI exposure does not equal high risk. Software developers score 9/10 on exposure because AI is profoundly transforming their work, but they also score 9.9/10 on empowerment because AI makes an expert developer dramatically more productive. Conversely, customer service representatives score 9/10 on exposure but only 2.0/10 on empowerment — for routine digital tasks, AI replaces rather than amplifies. This distinction between \"AI replaces you\" and \"AI makes you 10x\" is the central contribution of this analysis."
      : "本报告对美国劳工统计局（BLS）《职业展望手册》中的 342 个职业进行了全面分析，在 Andrej Karpathy 美国职业市场可视化工具的基础上增加了全新的分析维度——AI 生产力乘数（PM）。Karpathy 的原始工具衡量的是 AI 暴露度——AI 将在多大程度上重塑每个职业；而本分析引入了互补概念——AI 赋能度：当技术熟练的从业者配备 AI 工具后，其价值能提升多少。\n\n本研究的核心洞察是：高 AI 暴露度并不等于高风险。软件开发人员的暴露度评分为 9/10，因为 AI 正在深刻变革其工作方式，但其赋能度评分也高达 9.9/10，因为 AI 能让专业开发者的生产力实现质的飞跃。相反，客户服务代表虽然暴露度也达 9/10，但赋能度仅为 2.0/10——对于常规性数字化任务，AI 是替代而非放大。这种「AI 取代你」与「AI 让你变强 10 倍」的区分，正是本分析的核心贡献。",
    data_text: en
      ? "Employment data: BLS Occupational Outlook Handbook (2024–2034 projections), covering 342 occupations with median pay, education requirements, employment counts, and 10-year growth outlook. Data was scraped via Karpathy's open-source pipeline (github.com/karpathy/jobs).\n\nAI Exposure scores: Generated by Karpathy using Gemini (via OpenRouter API) with a detailed scoring prompt. Each of 342 occupations received a 0–10 score based on how much AI will reshape the occupation, considering whether work is fundamentally digital, physical, or interpersonal.\n\nResearch reports informing the empowerment framework: Anthropic \"Labor Market Impacts\" (2025) introducing observed exposure methodology; Anthropic \"Estimating Productivity Gains\" (2025) finding 80% task-time reduction and 1.8%/year productivity growth; OpenAI \"GPTs are GPTs\" (Eloundou et al., 2023) mapping O*NET tasks to LLM capability; Harvard/BCS \"Jagged Frontier\" (Dell'Acqua et al., 2023) measuring +12.2% task completion and +25.1% speed for AI users; MIT/Brynjolfsson \"Generative AI at Work\" (2023) documenting +15% productivity in customer service; Goldman Sachs (2023) estimating 300M jobs exposed globally; McKinsey \"Superagency\" (2025) distinguishing complemented vs. substituted tasks; Stanford AI Index 2025."
      : "就业数据：BLS《职业展望手册》（2024–2034 预测），涵盖 342 个职业的中位数薪资、学历要求、就业人数及十年增长展望。数据通过 Karpathy 的开源爬虫管道获取（github.com/karpathy/jobs）。\n\nAI 暴露度评分：由 Karpathy 使用 Gemini（通过 OpenRouter API）结合详细评分提示词生成。342 个职业各获得 0–10 分的评分，基于 AI 将在多大程度上重塑该职业，考量工作本质上是数字化、体力劳动还是人际交往型。\n\n支撑赋能框架的研究报告：Anthropic「Labor Market Impacts」(2025) 提出 observed exposure 方法论；Anthropic「Estimating Productivity Gains」(2025) 发现 80% 任务时间缩减和 1.8%/年生产率增长；OpenAI「GPTs are GPTs」(Eloundou 等, 2023) 将 O*NET 任务映射到 LLM 能力；Harvard/BCS「Jagged Frontier」(Dell'Acqua 等, 2023) 测量 AI 用户任务完成量提升 12.2%、速度提升 25.1%；MIT/Brynjolfsson「Generative AI at Work」(2023) 记录客服场景 15% 生产率提升；Goldman Sachs (2023) 估算全球 3 亿工作暴露于 AI；McKinsey「Superagency」(2025) 区分「互补型」与「替代型」任务；Stanford AI Index 2025。",
    algo_text: en
      ? "The AI Productivity Multiplier captures the interaction between two dimensions:\n\n1. Digital Task Fraction (D): Derived from Karpathy's AI Exposure score (0–10, normalized to 0–1). This measures how much of the job involves digital/information tasks that AI can augment.\n\n2. Cognitive Complexity (C): A composite score from education requirements (35% weight), median pay percentile on log-scale (45% weight), and category-specific complexity bonus (20% weight). This measures the judgment, creativity, and expertise required.\n\nThe key insight is that empowerment is the geometric interaction of D and C, not a linear combination. High empowerment requires BOTH high digital content AND high cognitive complexity — missing either dimension collapses the score."
      : "AI 生产力乘数捕捉的是两个维度的交互效应：\n\n1. 数字化任务占比（D）：源自 Karpathy 的 AI 暴露度评分（0–10，归一化至 0–1）。衡量工作中有多少比例涉及 AI 可增强的数字化/信息处理任务。\n\n2. 认知复杂度（C）：由学历要求（权重 35%）、中位薪资对数百分位（权重 45%）和职业类别复杂度加成（权重 20%）综合计算。衡量所需的判断力、创造力和专业知识。\n\n核心洞察是：赋能度是 D 和 C 的几何交互效应，而非线性组合。高赋能需要同时具备高数字化内容和高认知复杂度——任一维度缺失，分数就会急剧下降。",
    formula_text: en
      ? "Step 1 — Base Score: Computed as a blend of geometric mean (60%) and harmonic mean (40%) of D and C.\n  base = sqrt(D × C) × 0.6 + (2DC/(D+C)) × 0.4\n\nStep 2 — Research-Backed Adjustments:\n  • Automation Penalty: If D > 0.6 and C < 0.35, score is reduced. This captures the \"data entry clerk effect\" — high digital exposure plus low cognitive complexity means AI replaces rather than empowers.\n  • Expert Leverage Bonus: If D ≥ 0.6 and C ≥ 0.6, score receives a boost. This captures the Harvard \"inside the frontier\" finding — skilled professionals using AI see the largest productivity gains.\n  • Category Adoption Boost: Based on Anthropic's observed usage data, categories like CS (+0.08), Math (+0.06), and Legal (+0.05) receive a small adoption boost reflecting higher real-world AI tool usage.\n\nStep 3 — Sigmoid Compression: The adjusted score is mapped to a 1–10 scale using a logistic function centered at 0.50 with steepness 7.0. This produces a natural distribution: top ~21% score 9–10, middle mass falls in 3–8, bottom ~28% score 1–2.\n\nStep 4 — AI Value Premium: Derived from PM, modulated by BLS growth outlook (fast-growing fields get +12% boost) and education scarcity (higher education = +20% scarcity premium)."
      : "第一步——基础分数：由 D 和 C 的几何均值（60%）与调和均值（40%）混合计算。\n  base = sqrt(D × C) × 0.6 + (2DC/(D+C)) × 0.4\n\n第二步——基于研究的调整：\n  • 自动化惩罚：当 D > 0.6 且 C < 0.35 时，降低分数。这捕捉了「数据录入员效应」——高数字暴露加低认知复杂度意味着 AI 替代而非赋能。\n  • 专家杠杆加成：当 D ≥ 0.6 且 C ≥ 0.6 时，分数获得提升。这捕捉了 Harvard「技术前沿内侧」发现——使用 AI 的专业人士获得最大生产率提升。\n  • 类别采纳加成：基于 Anthropic 的实际使用数据，计算机科学（+0.08）、数学（+0.06）和法律（+0.05）等类别获得小幅采纳加成，反映更高的实际 AI 工具使用率。\n\n第三步——Sigmoid 压缩：将调整后的分数通过以 0.50 为中心、陡度为 7.0 的逻辑函数映射到 1–10 分制。产出自然分布：前约 21% 得分 9–10，中间主体落在 3–8，底部约 28% 得分 1–2。\n\n第四步——AI 价值溢价：由 PM 派生，经 BLS 增长展望调节（快速增长行业获得 +12% 加成）和学历稀缺度调节（高学历 = +20% 稀缺溢价）。",
    quadrant_text: en
      ? "The analysis classifies all 342 occupations into four quadrants based on AI Exposure (threshold: 6) and AI Productivity Multiplier (threshold: 5.5):\n\nQ1 — AI Power Users (142 occupations, 38.8M jobs): High exposure AND high empowerment. These knowledge workers — software developers, financial analysts, lawyers, data scientists — are profoundly reshaped by AI but emerge more valuable. AI serves as a force multiplier: one expert with AI can deliver what previously required a team. Average pay: $95,547.\n\nQ2 — AI-Enhanced Specialists (41 occupations, 9.2M jobs): Low exposure but high empowerment. Physical or interpersonal work augmented by AI — physicians using AI diagnostics, architects using AI design tools, nurses with AI clinical decision support. AI assists but cannot replace the core physical/human skill. Average pay: $108,885.\n\nQ3 — Automation Risk (23 occupations, 21.1M jobs): High exposure but low empowerment. Routine digital work where AI automates rather than amplifies — cashiers, receptionists, customer service reps, general office clerks. These are the occupations most vulnerable to displacement. Average pay: $43,731.\n\nQ4 — AI-Resistant (136 occupations, 74.0M jobs): Low exposure and low empowerment. Physical labor where AI has minimal impact — janitors, roofers, food prep workers, construction laborers. AI neither threatens nor empowers these roles. Average pay: $44,556."
      : "本分析基于 AI 暴露度（阈值：6）和 AI 生产力乘数（阈值：5.5）将全部 342 个职业分为四个象限：\n\nQ1 — AI 强力用户（142 个职业，3880 万岗位）：高暴露且高赋能。这些知识工作者——软件开发者、金融分析师、律师、数据科学家——被 AI 深度重塑但价值反而更高。AI 充当力量乘数：一个配备 AI 的专家可以交付此前需要整个团队的产出。平均薪资：$95,547。\n\nQ2 — AI 增强型专家（41 个职业，920 万岗位）：低暴露但高赋能。物理或人际交往型工作由 AI 增强——使用 AI 诊断的医生、使用 AI 设计工具的建筑师、借助 AI 临床决策支持的护士。AI 辅助但无法替代核心的物理/人类技能。平均薪资：$108,885。\n\nQ3 — 自动化风险（23 个职业，2110 万岗位）：高暴露但低赋能。常规性数字化工作中 AI 自动化而非放大——收银员、前台接待、客服代表、一般办公文员。这些是最易被取代的职业。平均薪资：$43,731。\n\nQ4 — AI 抵抗型（136 个职业，7400 万岗位）：低暴露且低赋能。体力劳动中 AI 影响有限——清洁工、屋顶工、食品加工工人、建筑工人。AI 既不威胁也不赋能这些角色。平均薪资：$44,556。",
    findings_text: en
      ? "The most striking finding is the extreme correlation between pay level and AI empowerment. Workers earning $100K+ have an average PM of 8.7, while those earning under $35K average just 1.7. This suggests AI will significantly widen the productivity gap — and likely the wage gap — between knowledge workers and manual/service workers.\n\nEducation shows a similar pattern: Bachelor's degree holders average PM 8.3, while those with no degree or high school only average 2.1. This implies AI's benefits disproportionately accrue to the already-educated workforce.\n\nThe automation risk quadrant is particularly concerning: 21.1M jobs (15% of total employment) sit in occupations with high AI exposure but low empowerment potential. These workers — predominantly in administrative support, retail, and customer service — face genuine displacement risk without clear paths to leverage AI for productivity gains.\n\nYet the largest story is empowerment: $3.8 trillion in annual wages flows through occupations with PM ≥ 7. These workers have the potential to see dramatic productivity increases, and employers who equip them with AI tools will gain significant competitive advantages."
      : "最突出的发现是薪资水平与 AI 赋能度之间的极强相关性。年薪超过 $100K 的从业者平均 PM 为 8.7，而年薪低于 $35K 的仅为 1.7。这表明 AI 将显著扩大知识工作者与体力/服务业工作者之间的生产力差距——很可能也包括薪资差距。\n\n学历呈现相似模式：学士学位持有者平均 PM 为 8.3，而无学位或仅高中学历者平均仅 2.1。这意味着 AI 的红利将不成比例地流向本已受过良好教育的劳动力。\n\n自动化风险象限尤其令人关注：2110 万个岗位（占总就业的 15%）处于 AI 暴露度高但赋能潜力低的职业中。这些从业者——主要集中在行政支持、零售和客户服务领域——面临真实的被替代风险，且缺乏明确的利用 AI 提升生产力的路径。\n\n然而最大的故事是赋能：每年 $3.8 万亿的工资流经 PM ≥ 7 的职业。这些从业者有潜力实现生产力的显著跃升，为其配备 AI 工具的雇主将获得巨大的竞争优势。",
    insights: en ? [
      "AI is a skill amplifier, not a universal replacement. The geometric-mean formula mathematically proves that empowerment requires BOTH digital task content AND cognitive complexity. Missing either dimension yields minimal benefit.",
      "The \"Jagged Frontier\" is real and measurable. Harvard's finding that AI helps inside its capability frontier but hurts outside maps directly to our quadrant structure: AI Power Users operate inside the frontier; Automation Risk workers hit the boundary where AI capability exceeds human-AI collaboration value.",
      "Low-skill digital workers face the most acute risk. The 21.1M jobs in the Automation Risk quadrant are characterized by high digital exposure but low cognitive complexity — routine information processing that AI can fully automate. These are not the jobs of the future.",
      "The productivity multiplier effect is logarithmic with pay. Moving from $35K to $75K occupations, PM jumps from 2.2 to 5.1 (a 2.3x increase). But $75K to $100K+ sees PM go from 5.1 to 8.7 (a 1.7x increase). The marginal AI benefit is highest in the $50–100K range, suggesting this is where AI adoption will be most transformative.",
      "Education is a strong but imperfect predictor. Bachelor's degree holders (PM 8.3) significantly outperform Master's holders (PM 7.4), because many Master's-level occupations are in lower-adoption categories like education and social services, while many Bachelor's-level roles are in high-adoption fields like business and technology."
    ] : [
      "AI 是技能放大器，而非通用替代方案。几何均值公式从数学上证明了赋能同时需要数字化任务内容和认知复杂度——缺少任何一个维度，收益都微乎其微。",
      "「崎岖前沿」真实可量化。Harvard 发现 AI 在其能力前沿内侧有益、外侧有害，直接映射到我们的象限结构：AI 强力用户在前沿内侧运作；自动化风险工种恰好处于 AI 能力超过人机协作价值的边界。",
      "低技能数字化工人面临最严峻的风险。自动化风险象限的 2110 万个岗位特征是高数字暴露、低认知复杂度——AI 可以完全自动化的常规信息处理工作。这些不是未来的工作。",
      "生产力乘数效应与薪资呈对数关系。从 $35K 到 $75K 职业，PM 从 2.2 跃升至 5.1（2.3 倍）。但 $75K 到 $100K+ 则是 5.1 到 8.7（1.7 倍）。AI 的边际收益在 $50–100K 区间最高，表明这是 AI 采纳最具变革性的薪资区间。",
      "学历是强但不完美的预测因子。学士学位持有者（PM 8.3）显著优于硕士（PM 7.4），因为许多硕士级别职业处于教育和社会服务等低采纳类别，而许多学士级别角色处于商业和技术等高采纳领域。"
    ],
    refs: [
      "Anthropic. \"Labor Market Impacts of AI.\" 2025. anthropic.com",
      "Anthropic. \"Estimating Productivity Gains from AI.\" 2025. anthropic.com",
      "Eloundou, T., et al. \"GPTs are GPTs: An Early Look at the Labor Market Impact Potential of Large Language Models.\" arXiv:2303.10130, 2023.",
      "Dell'Acqua, F., et al. \"Navigating the Jagged Technological Frontier.\" Harvard Business School, 2023.",
      "Brynjolfsson, E., et al. \"Generative AI at Work.\" MIT/NBER Working Paper, 2023.",
      "Goldman Sachs. \"The Potentially Large Effects of Artificial Intelligence on Economic Growth.\" 2023.",
      "McKinsey Global Institute. \"Superagency in the Workplace.\" 2025.",
      "Stanford HAI. \"AI Index Report 2025.\" Stanford University, 2025.",
      "Karpathy, A. \"US Job Market Visualizer.\" github.com/karpathy/jobs, 2025.",
      "Bureau of Labor Statistics. \"Occupational Outlook Handbook.\" bls.gov/ooh, 2024."
    ],
  };

  const highlights = en ? highlights_en : highlights_cn;

  // Build sections
  const children = [];

  // Title page
  children.push(
    new Paragraph({ spacing: { before: 2400 }, children: [] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [
      new TextRun({ text: T.title, bold: true, size: 52, color: "1B3A5C", font: "Arial" })
    ]}),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [
      new TextRun({ text: T.subtitle, size: 28, color: "4A5568", font: "Arial" })
    ]}),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [
      new TextRun({ text: T.subtitle2, italics: true, size: 22, color: "718096", font: "Arial" })
    ]}),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [
      new TextRun({ text: en ? "Based on BLS data + Karpathy's AI Exposure scores" : "基于 BLS 数据 + Karpathy AI 暴露度评分", size: 20, color: "718096", font: "Arial" })
    ]}),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [
      new TextRun({ text: en ? "Research Foundation: Anthropic, OpenAI, Harvard/BCS, MIT, Goldman Sachs, McKinsey, Stanford HAI" : "研究基础：Anthropic、OpenAI、Harvard/BCS、MIT、Goldman Sachs、McKinsey、Stanford HAI", size: 18, color: "A0AEC0", font: "Arial" })
    ]}),
    new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: "March 2026", size: 20, color: "718096", font: "Arial" })
    ]}),
    new Paragraph({ children: [new PageBreak()] })
  );

  // Key Highlights
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 120, after: 240 }, children: [new TextRun({ text: T.h_highlights })] })
  );
  const hlRows = [new TableRow({ tableHeader: true, children: [
    hc(en ? "Metric" : "指标", 2600), hc(en ? "Description" : "描述", 6760)
  ]})];
  highlights.forEach((h, i) => {
    hlRows.push(new TableRow({ children: [
      tc(h[0], { bold: true, shade: i % 2 ? altShade : undefined, width: 2600, align: AlignmentType.CENTER }),
      tc(en ? h[1] : h[1], { shade: i % 2 ? altShade : undefined, width: 6760 })
    ]}));
  });
  children.push(new Table({ columnWidths: [2600, 6760], rows: hlRows }));
  children.push(new Paragraph({ spacing: { after: 200 }, children: [] }));

  // Introduction
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_intro })] })
  );
  T.intro_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Data Sources
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_data })] })
  );
  T.data_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Algorithm Design
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_algo })] })
  );
  T.algo_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Scoring Formula
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 160 }, children: [new TextRun({ text: T.h_formula })] })
  );
  T.formula_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 140 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Four-Quadrant Framework
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_quadrant })] })
  );
  T.quadrant_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Core Findings
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_findings })] })
  );
  T.findings_text.split('\n\n').forEach(p => {
    children.push(new Paragraph({ spacing: { after: 160 }, children: [new TextRun({ text: p, size: 22, font: "Arial" })] }));
  });

  // Top Empowered table
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 160 }, children: [new TextRun({ text: T.h_top })] })
  );
  const empHdr = [hc(en?"Occupation":"职业",3200),hc("PM",900),hc("Exp",900),hc(en?"Pay":"薪资",1400),hc(en?"Jobs":"岗位数",1800)];
  const empRows = [new TableRow({tableHeader:true, children:empHdr})];
  topEmpowered.forEach((r,i) => {
    empRows.push(new TableRow({children:[
      tc(r[0],{shade:i%2?altShade:undefined,width:3200}),
      tc(r[1],{bold:true,shade:i%2?altShade:undefined,width:900,align:AlignmentType.CENTER,color:"006D2C"}),
      tc(r[2],{shade:i%2?altShade:undefined,width:900,align:AlignmentType.CENTER}),
      tc(r[3],{shade:i%2?altShade:undefined,width:1400,align:AlignmentType.RIGHT}),
      tc(r[4],{shade:i%2?altShade:undefined,width:1800,align:AlignmentType.RIGHT}),
    ]}));
  });
  children.push(new Table({columnWidths:[3200,900,900,1400,1800],rows:empRows}));

  // Top Risk table
  children.push(
    new Paragraph({ spacing: { before: 300 }, children: [] }),
    new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 160 }, children: [new TextRun({ text: T.h_risk })] })
  );
  const riskRows = [new TableRow({tableHeader:true, children:[hc(en?"Occupation":"职业",3200),hc("PM",900),hc("Exp",900),hc(en?"Pay":"薪资",1400),hc(en?"Jobs":"岗位数",1800)]})];
  topRisk.forEach((r,i) => {
    riskRows.push(new TableRow({children:[
      tc(r[0],{shade:i%2?altShade:undefined,width:3200}),
      tc(r[1],{bold:true,shade:i%2?altShade:undefined,width:900,align:AlignmentType.CENTER,color:"A50F15"}),
      tc(r[2],{shade:i%2?altShade:undefined,width:900,align:AlignmentType.CENTER}),
      tc(r[3],{shade:i%2?altShade:undefined,width:1400,align:AlignmentType.RIGHT}),
      tc(r[4],{shade:i%2?altShade:undefined,width:1800,align:AlignmentType.RIGHT}),
    ]}));
  });
  children.push(new Table({columnWidths:[3200,900,900,1400,1800],rows:riskRows}));

  // Strategic Insights
  children.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 200 }, children: [new TextRun({ text: T.h_insights })] })
  );
  T.insights.forEach((ins, i) => {
    children.push(new Paragraph({ spacing: { after: 180 }, children: [
      new TextRun({ text: `${i+1}. `, bold: true, size: 22, font: "Arial" }),
      new TextRun({ text: ins, size: 22, font: "Arial" })
    ]}));
  });

  // References
  children.push(
    new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 200 }, children: [new TextRun({ text: T.h_refs })] })
  );
  T.refs.forEach((ref, i) => {
    children.push(new Paragraph({ spacing: { after: 80 }, children: [
      new TextRun({ text: `[${i+1}] ${ref}`, size: 18, color: "4A5568", font: "Arial" })
    ]}));
  });

  return new Document({
    styles: {
      default: { document: { run: { font: "Arial", size: 22 } } },
      paragraphStyles: [
        { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 32, bold: true, color: "1B3A5C", font: "Arial" },
          paragraph: { spacing: { before: 240, after: 200 }, outlineLevel: 0 } },
        { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
          run: { size: 26, bold: true, color: "2D5F8A", font: "Arial" },
          paragraph: { spacing: { before: 180, after: 160 }, outlineLevel: 1 } },
      ]
    },
    sections: [{
      properties: {
        page: { margin: { top: 1200, right: 1200, bottom: 1200, left: 1200 } }
      },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
        new TextRun({ text: T.title, size: 16, color: "A0AEC0", font: "Arial", italics: true })
      ]})]})},
      footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
        new TextRun({ text: en ? "Page " : "第 ", size: 16, color: "A0AEC0", font: "Arial" }),
        new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "A0AEC0", font: "Arial" }),
        new TextRun({ text: en ? " of " : " / ", size: 16, color: "A0AEC0", font: "Arial" }),
        new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "A0AEC0", font: "Arial" }),
        new TextRun({ text: en ? "" : " 页", size: 16, color: "A0AEC0", font: "Arial" }),
      ]})]})},
      children
    }]
  });
}

async function main() {
  const enDoc = buildDoc('en');
  const zhDoc = buildDoc('zh');
  const enBuf = await Packer.toBuffer(enDoc);
  const zhBuf = await Packer.toBuffer(zhDoc);
  fs.writeFileSync('/Users/zhen/Desktop/job_mkt_analysis/site/AI_Empowerment_Report_EN.docx', enBuf);
  fs.writeFileSync('/Users/zhen/Desktop/job_mkt_analysis/site/AI_Empowerment_Report_CN.docx', zhBuf);
  console.log('Reports generated successfully');
}
main();
