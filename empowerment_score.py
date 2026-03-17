"""
AI Empowerment Scoring Framework for 342 BLS Occupations
=========================================================

Research Foundation:
  - Anthropic "Labor Market Impacts" (2025): observed exposure = theoretical x observed usage
  - Anthropic "Estimating Productivity Gains" (2025): 80% task time reduction; 1.8%/yr productivity gain
  - OpenAI "GPTs are GPTs" (Eloundou et al., 2023): O*NET task-level exposure mapping
  - Harvard/BCS "Jagged Frontier" (Dell'Acqua et al., 2023): +12.2% tasks, +25.1% speed
  - MIT "Generative AI at Work" (Brynjolfsson et al., 2023): +15% CS productivity
  - Goldman Sachs (2023): 25-50% tasks automatable, 7% global GDP boost
  - McKinsey "Superagency" (2025): complemented vs. substituted tasks
  - Stanford AI Index 2025: AI boosts productivity but not necessarily reduces employment

Key Distinction — AI Exposure vs. AI Empowerment:
  Exposure (Karpathy): "How much will AI reshape this occupation?" — disruption risk
  Empowerment (this framework): "How much more valuable does a skilled worker become WITH AI?"

  Critical examples:
    Data Entry Clerk: exposure=10, empowerment=LOW (replaced, not empowered)
    Software Engineer: exposure=9, empowerment=VERY HIGH (AI multiplies expert output)
    Roofer: exposure=1, empowerment=LOW (AI has little to offer)
    Surgeon: exposure=4, empowerment=HIGH (AI assists diagnosis, planning, precision)

Methodology:
  We score two dimensions and derive empowerment from their interaction:

  1. Digital Task Fraction (D): from Karpathy's exposure score (0-10 → 0-1)
     - How much of the job involves digital/information tasks that AI can augment?

  2. Cognitive Complexity (C): composite of education + pay + category adjustment
     - How complex, judgmental, and creative are the tasks?
     - High C means human expertise creates irreplaceable value

  The empowerment score captures the INTERACTION between D and C:
     - High D + High C → VERY HIGH empowerment (AI supercharges expert work)
     - High D + Low C → LOW empowerment (AI automates routine digital work)
     - Low D + High C → MODERATE empowerment (AI assists but can't replace physical skill)
     - Low D + Low C → VERY LOW empowerment (manual labor, limited AI impact)

  This maps directly to the four-quadrant analysis requested.
"""

import csv
import json
import math

# ──────────────────────────────────────────────────────────────
# Constants
# ──────────────────────────────────────────────────────────────

EDUCATION_SCORES = {
    "Doctoral or professional degree": 10,
    "Master's degree": 8,
    "Bachelor's degree": 6,
    "Associate's degree": 4,
    "Postsecondary nondegree award": 3,
    "Some college, no degree": 2,
    "High school diploma or equivalent": 1,
    "No formal educational credential": 0,
    "See How to Become One": 3,  # typically mixed, default moderate
    "": 2,  # missing data
}

# Category-level adjustments for cognitive complexity
# Based on research: some categories inherently require more judgment/creativity
CATEGORY_COMPLEXITY_BONUS = {
    "computer-and-information-technology": 1.5,  # Anthropic: 19% of total productivity gains
    "math": 1.2,
    "legal": 1.3,  # High judgment, regulatory complexity
    "management": 0.8,  # Mix of strategic + administrative
    "business-and-financial": 1.0,
    "architecture-and-engineering": 1.0,
    "life-physical-and-social-science": 1.0,
    "healthcare": 0.8,  # High expertise but much is physical
    "arts-and-design": 1.2,  # Creative leverage with AI
    "media-and-communication": 1.1,
    "education-training-and-library": 0.7,  # Harvard: AI helps but pedagogy is interpersonal
    "community-and-social-service": 0.5,
    "sales": 0.6,
    "entertainment-and-sports": 0.9,
    "office-and-administrative-support": 0.3,  # Mostly routine
    "protective-service": 0.4,
    "personal-care-and-service": 0.2,
    "food-preparation-and-serving": 0.1,
    "building-and-grounds-cleaning": 0.0,
    "construction-and-extraction": 0.1,
    "installation-maintenance-and-repair": 0.2,
    "production": 0.2,
    "farming-fishing-and-forestry": 0.1,
    "transportation-and-material-moving": 0.1,
    "military": 0.5,
}

# Category-level empowerment profile templates
# Based on Anthropic's productivity findings + Harvard's jagged frontier + MIT's skill-gap findings
PROFILE_TEMPLATES = {
    "computer-and-information-technology": {
        "high": "Full-stack engineer who uses AI as a coding partner — generates boilerplate, debugs, writes tests, and reviews PRs at 3-5x speed. Masters prompt engineering and AI-assisted architecture design. Can solo-build systems that previously required a team of 5.",
        "medium": "Developer who integrates AI copilots into daily workflow for code completion, documentation, and refactoring. Comfortable iterating with AI but still relies on traditional debugging for complex systems.",
        "low": "IT support/operations role that uses AI for ticket routing and knowledge base search but core work remains hands-on troubleshooting."
    },
    "math": {
        "high": "Quantitative analyst who leverages AI for rapid model prototyping, data exploration, and statistical inference. Can test 10x more hypotheses per day, turning AI into a research accelerator.",
        "medium": "Statistician who uses AI for data cleaning, visualization, and preliminary analysis. Human judgment still drives model selection and interpretation.",
        "low": "Math-adjacent role where AI assists with calculations but core work involves client interaction or physical measurement."
    },
    "legal": {
        "high": "Attorney who uses AI for comprehensive case research, contract analysis, and brief drafting at 5x throughput. Focuses human time on strategy, negotiation, and courtroom advocacy. Can handle case loads that previously required a team.",
        "medium": "Legal professional who uses AI for document review, due diligence, and research summaries. AI handles first-pass analysis; human provides judgment and client counsel.",
        "low": "Legal support role where AI assists with filing and scheduling but interpersonal and procedural tasks dominate."
    },
    "management": {
        "high": "Executive who uses AI for real-time data synthesis, scenario modeling, and decision support. Can process market intelligence, financial reports, and competitive analysis at unprecedented speed. Becomes a one-person strategy team.",
        "medium": "Manager who leverages AI for reporting, communication drafting, and meeting preparation. AI handles information gathering; human drives leadership and team dynamics.",
        "low": "Facilities/operations manager where most value comes from physical presence and interpersonal coordination."
    },
    "business-and-financial": {
        "high": "Financial analyst or consultant who uses AI to process vast datasets, build complex models, and generate insight reports at 5x speed. Can deliver partner-level analysis quality as a mid-career professional. AI makes one analyst as productive as a small team.",
        "medium": "Business professional who uses AI for spreadsheet automation, market research, and client presentation drafting. AI accelerates routine analysis.",
        "low": "Administrative or compliance role where AI helps with form processing but human verification remains essential."
    },
    "architecture-and-engineering": {
        "high": "Engineer who uses AI for rapid design iteration, simulation, and optimization. Can explore 100x more design variations, catching issues early. AI-assisted CAD and structural analysis compress months of work into weeks.",
        "medium": "Technical professional who uses AI for documentation, calculation verification, and standards compliance checking. Core design work still requires human spatial reasoning.",
        "low": "Engineering technician where hands-on testing and physical inspection dominate the workflow."
    },
    "life-physical-and-social-science": {
        "high": "Researcher who uses AI for literature synthesis, hypothesis generation, experimental design, and data analysis. Can survey 1000x more papers and identify non-obvious patterns. Accelerates the scientific discovery cycle dramatically.",
        "medium": "Scientist who uses AI for data processing, statistical analysis, and report writing. Lab work and fieldwork remain human-driven.",
        "low": "Lab technician or field worker where AI assists with data recording but physical sample collection and processing are primary tasks."
    },
    "healthcare": {
        "high": "Physician or specialist who uses AI for diagnostic support, treatment planning, and medical literature synthesis. Can review imaging, lab results, and patient histories with AI as a tireless second opinion. Reduces diagnostic error and expands patient capacity.",
        "medium": "Healthcare professional who uses AI for charting, scheduling optimization, and clinical decision support. Core patient care remains hands-on.",
        "low": "Healthcare support role focused on direct patient care, physical therapy, or nursing assistance where human touch is irreplaceable."
    },
    "arts-and-design": {
        "high": "Designer or creative director who uses AI as a creative multiplier — rapid prototyping, style exploration, and production at 10x speed. Curates and refines AI output with expert taste. One designer can produce the output of an entire studio.",
        "medium": "Creative professional who uses AI for mood boards, initial concepts, and production assets. Human creativity drives direction; AI handles execution.",
        "low": "Craft-focused role where physical skill and material handling are primary (ceramics, fine art, etc.)."
    },
    "media-and-communication": {
        "high": "Writer, editor, or content strategist who uses AI for research, drafting, editing, and multi-format content production. Can produce and publish across 5x more channels with consistent quality. AI handles first drafts; human provides voice, insight, and editorial judgment.",
        "medium": "Communications professional who uses AI for press releases, social media scheduling, and audience analytics. AI accelerates routine content production.",
        "low": "Broadcast or field journalism role where on-location presence and real-time reporting are primary."
    },
    "education-training-and-library": {
        "high": "Educator who uses AI to create personalized learning paths, auto-grade assignments, generate practice problems, and provide 24/7 tutoring support. Can effectively teach 3x more students with better individual attention through AI-assisted differentiation.",
        "medium": "Teacher who uses AI for lesson planning, administrative tasks, and supplementary materials. Core instruction remains human-led and relationship-driven.",
        "low": "Education support role focused on in-person student interaction, counseling, or physical education."
    },
    "community-and-social-service": {
        "high": "Social service professional who uses AI for case documentation, resource matching, and outcome prediction. Can manage larger caseloads while maintaining quality of care through AI-assisted triage and follow-up.",
        "medium": "Counselor or social worker who uses AI for progress notes, treatment planning research, and community resource databases.",
        "low": "Direct service provider where empathy, presence, and crisis intervention are primary — AI plays minimal role."
    },
    "sales": {
        "high": "Sales strategist who uses AI for lead scoring, personalized outreach at scale, competitive intelligence, and deal analysis. Can manage a pipeline 3x larger with AI handling research, email drafting, and CRM updates.",
        "medium": "Sales professional who uses AI for prospect research, proposal drafting, and follow-up automation. Relationship building remains human-driven.",
        "low": "Retail or field sales role where in-person interaction and product demonstration are primary."
    },
    "entertainment-and-sports": {
        "high": "Content creator or producer who uses AI for script development, visual effects, music composition, and audience analytics. Can produce broadcast-quality content with a fraction of traditional crew size.",
        "medium": "Entertainment professional who uses AI for scheduling, performance analysis, or content editing. Live performance and physical skill remain human.",
        "low": "Athlete, performer, or coach where physical talent and real-time human interaction are the core value."
    },
    "office-and-administrative-support": {
        "high": "Executive assistant or office manager who uses AI to automate scheduling, correspondence, data entry, and document management. Becomes a strategic coordinator rather than a task executor, handling the workload of 3-4 traditional admin roles.",
        "medium": "Administrative professional who uses AI for email triage, meeting notes, and basic document processing.",
        "low": "Administrative role that is primarily routine data processing — high risk of full automation rather than empowerment."
    },
    "protective-service": {
        "high": "Investigator or intelligence analyst who uses AI for pattern recognition, surveillance analysis, and report generation. Can process 100x more data to identify threats and build cases.",
        "medium": "Security professional who uses AI for monitoring, access control, and incident reporting. Physical presence and response remain human.",
        "low": "Frontline protective role (patrol, firefighting) where physical courage and real-time judgment in dangerous environments are primary."
    },
    "personal-care-and-service": {
        "high": "Service professional who uses AI for client management, personalized recommendations, and business operations. Scales a personal service business beyond what was previously possible.",
        "medium": "Personal care provider who uses AI for scheduling, inventory management, and client communications.",
        "low": "Hands-on care provider where physical skill and personal attention are the entire value proposition."
    },
    "food-preparation-and-serving": {
        "high": "Restaurant manager or chef who uses AI for menu optimization, inventory forecasting, and customer analytics. Can run more efficient operations and scale concepts faster.",
        "medium": "Food service supervisor who uses AI for scheduling, ordering, and quality tracking.",
        "low": "Line cook or server where speed, physical dexterity, and interpersonal warmth are primary."
    },
    "building-and-grounds-cleaning": {
        "high": "Facilities management professional who uses AI for predictive maintenance, resource scheduling, and quality monitoring.",
        "medium": "Cleaning supervisor who uses AI for route optimization and supply management.",
        "low": "Cleaning or groundskeeping worker where physical labor is the entire job. AI has negligible impact."
    },
    "construction-and-extraction": {
        "high": "Construction manager who uses AI for project planning, cost estimation, and safety monitoring. Can manage more complex projects with AI-assisted scheduling and risk analysis.",
        "medium": "Skilled tradesperson who uses AI-enhanced tools for measurement, planning, and compliance checking.",
        "low": "Manual construction or extraction worker where physical strength and endurance are primary."
    },
    "installation-maintenance-and-repair": {
        "high": "Maintenance engineer who uses AI for predictive diagnostics, repair guidance (AR/AI), and inventory management. Can service more equipment with fewer errors.",
        "medium": "Technician who uses AI diagnostic tools but core work is hands-on repair and installation.",
        "low": "General maintenance worker where physical repair skills dominate and AI has minimal application."
    },
    "production": {
        "high": "Production engineer or quality manager who uses AI for process optimization, defect detection, and supply chain management. Can oversee more complex operations with AI monitoring.",
        "medium": "Skilled production worker who uses AI-enhanced machinery and quality control systems.",
        "low": "Assembly line or machine operator where repetitive physical tasks dominate. AI may automate the job rather than empower the worker."
    },
    "farming-fishing-and-forestry": {
        "high": "Farm manager who uses precision agriculture AI for crop monitoring, yield prediction, and resource optimization. Can manage larger operations with data-driven decisions.",
        "medium": "Agricultural specialist who uses AI for soil analysis, pest identification, and weather-based planning.",
        "low": "Farm laborer or fisher where physical outdoor work in unpredictable conditions is primary."
    },
    "transportation-and-material-moving": {
        "high": "Logistics coordinator who uses AI for route optimization, fleet management, and demand forecasting. Can manage 3x more shipments with AI-assisted dispatch.",
        "medium": "Driver or operator who uses AI navigation, safety systems, and vehicle diagnostics.",
        "low": "Manual material handler or driver where physical presence and real-time vehicle operation are primary. Autonomous vehicles are the main AI impact — replacement, not empowerment."
    },
    "military": {
        "high": "Military intelligence or cyber operations specialist who uses AI for threat analysis, signal processing, and strategic planning. AI dramatically amplifies analytical capability.",
        "medium": "Military professional who uses AI for logistics, communications, and training simulations.",
        "low": "Combat or field role where physical fitness, leadership under fire, and real-time human judgment are paramount."
    },
}


def load_occupations(csv_path):
    """Load BLS occupation data from CSV."""
    occupations = []
    with open(csv_path, newline='', encoding='utf-8') as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Parse numeric fields
            pay = None
            if row.get('median_pay_annual'):
                try:
                    pay = float(row['median_pay_annual'])
                except ValueError:
                    pass

            num_jobs = None
            if row.get('num_jobs_2024'):
                try:
                    num_jobs = int(row['num_jobs_2024'])
                except ValueError:
                    pass

            outlook = None
            if row.get('outlook_pct'):
                try:
                    outlook = float(row['outlook_pct'])
                except ValueError:
                    pass

            occupations.append({
                "title": row['title'],
                "slug": row['slug'],
                "category": row['category'],
                "education": row.get('entry_education', ''),
                "pay": pay,
                "jobs": num_jobs,
                "outlook": outlook,
                "outlook_desc": row.get('outlook_desc', ''),
                "url": row.get('url', ''),
            })
    return occupations


def load_exposure_scores(json_path):
    """Load Karpathy's AI exposure scores."""
    with open(json_path) as f:
        scores = json.load(f)
    return {s['slug']: s for s in scores}


def compute_education_score(edu_str):
    """Map education string to 0-10 score."""
    return EDUCATION_SCORES.get(edu_str, 2)


def compute_pay_score(pay, all_pays):
    """Normalize pay to 0-10 using percentile ranking."""
    if pay is None:
        return 5.0  # default to median
    # Use log scale for pay (handles wide range better)
    log_pays = sorted([math.log(p) for p in all_pays if p and p > 0])
    if not log_pays:
        return 5.0
    log_pay = math.log(pay)
    # Find percentile
    rank = sum(1 for lp in log_pays if lp <= log_pay) / len(log_pays)
    return round(rank * 10, 1)


def compute_empowerment_scores(occ, exposure, edu_score, pay_score):
    """
    Compute AI Productivity Multiplier and AI Value Premium.

    Redesigned formula using geometric-mean + sigmoid compression to produce
    a well-distributed spread across the 1-10 range.

    Research backing:
    - Anthropic: Software devs (high D, high C) = 19% of total productivity gains
    - Anthropic: Observed exposure = theoretical capability × observed adoption
    - Harvard/BCS: Skilled consultants + AI = +12.2% tasks, +25.1% speed
    - Harvard: "Jagged frontier" — AI helps inside frontier, hurts outside
    - MIT/Brynjolfsson: +15% productivity in CS; low-skill workers +34% relative gain
    - Goldman: 25-50% of tasks automatable → empowerment depends on WHICH tasks
    - McKinsey: Complemented tasks gain value; substituted tasks lose value
    """
    category = occ['category']

    # ── Step 1: Normalize inputs to 0-1 range ──
    D = exposure / 10.0  # digital task fraction (from Karpathy exposure)
    cat_bonus = CATEGORY_COMPLEXITY_BONUS.get(category, 0.5)

    # Cognitive complexity: weighted composite of education, pay, and category
    C_raw = (edu_score * 0.35 + pay_score * 0.45 + cat_bonus * 10 * 0.20) / 10.0
    C = min(1.0, max(0.0, C_raw))

    # ── Step 2: AI Productivity Multiplier ──
    # Core insight: empowerment is the GEOMETRIC interaction of D and C.
    # - Geometric mean: sqrt(D * C) — naturally penalizes if either dimension is low
    # - This prevents a high score when only ONE dimension is strong
    # - Then we apply sigmoid compression to spread values across 1-10

    # Base: geometric mean captures the fundamental synergy requirement
    geo_mean = math.sqrt(D * C)

    # Weighted harmonic component — further penalizes imbalance
    if D > 0 and C > 0:
        harmonic = 2 * D * C / (D + C)
    else:
        harmonic = 0.0

    # Blend geometric and harmonic means (60/40) for balanced sensitivity
    base_score = geo_mean * 0.6 + harmonic * 0.4

    # ── Adjustments based on research findings ──

    # Automation penalty: high exposure + low complexity = REPLACEMENT not empowerment
    # (Data Entry Clerk: D=1.0, C=0.15 → should score LOW)
    automation_penalty = 0.0
    if D > 0.6 and C < 0.35:
        penalty_strength = (D - 0.5) * (0.35 - C) / (0.5 * 0.35)
        automation_penalty = penalty_strength * 0.25

    # Expert leverage bonus: high D + high C = "inside the frontier" (Harvard)
    # Software Engineers, Financial Analysts, Research Scientists
    expert_bonus = 0.0
    if D >= 0.6 and C >= 0.6:
        expert_bonus = (D - 0.5) * (C - 0.5) * 0.8

    # Category-specific AI adoption factor (from Anthropic's observed usage data)
    # Some categories adopt AI more readily regardless of D/C scores
    adoption_boost = {
        "computer-and-information-technology": 0.08,
        "math": 0.06,
        "business-and-financial": 0.04,
        "legal": 0.05,
        "arts-and-design": 0.05,
        "media-and-communication": 0.04,
        "life-physical-and-social-science": 0.03,
        "architecture-and-engineering": 0.03,
    }.get(category, 0.0)

    # Combine
    adjusted = base_score + expert_bonus - automation_penalty + adoption_boost

    # ── Sigmoid compression: maps [0, 1] → [1, 10] with nice spread ──
    # Using logistic function centered at 0.50 with moderate steepness
    # This ensures: top ~3% get 9-10, middle bulk gets 4-8, bottom ~20% gets 1-3
    sigmoid_input = (adjusted - 0.50) * 7.0  # center at 0.50, steepness=7
    sigmoid_val = 1.0 / (1.0 + math.exp(-sigmoid_input))

    # Map sigmoid [0,1] → [1, 10]
    pm = 1.0 + sigmoid_val * 9.0

    # ── Step 3: AI Value Premium ──
    # How much more valuable does the worker become (compensation growth potential)?
    # Builds on PM but modulated by market dynamics

    outlook = occ.get('outlook') or 0
    outlook_factor = 1.0
    if outlook > 10:
        outlook_factor = 1.12  # fast-growing field amplifies premium
    elif outlook > 4:
        outlook_factor = 1.05
    elif outlook < -5:
        outlook_factor = 0.88  # declining field reduces premium

    # Scarcity: higher education = fewer people who can combine domain + AI skills
    scarcity = 1.0 + (edu_score / 10.0) * 0.20

    # VP derives from PM but with market modulation
    vp_base = (pm - 1.0) / 9.0  # normalize PM back to 0-1
    vp_adjusted = vp_base * outlook_factor * scarcity
    vp = 1.0 + min(1.0, max(0.0, vp_adjusted)) * 9.0

    return round(pm, 1), round(vp, 1), round(D * 10, 1), round(C * 10, 1)


def get_empowerment_tier(pm):
    """Map productivity multiplier to tier for profile selection."""
    if pm >= 7.0:
        return "high"
    elif pm >= 4.0:
        return "medium"
    else:
        return "low"


def generate_profile(occ, pm, vp):
    """Generate the 'Most Valuable Profile' text for an occupation."""
    category = occ['category']
    tier = get_empowerment_tier(pm)
    templates = PROFILE_TEMPLATES.get(category, PROFILE_TEMPLATES.get("management"))
    return templates.get(tier, templates.get("medium", "Professional who integrates AI tools into daily workflow."))


def compute_quadrant(exposure, pm):
    """
    Classify occupation into four quadrants:
    - Q1: High Exposure + High Empowerment → "AI Power Users" (transform and thrive)
    - Q2: Low Exposure + High Empowerment → "AI-Enhanced Specialists" (physical + AI assist)
    - Q3: High Exposure + Low Empowerment → "Automation Risk" (digital but routine)
    - Q4: Low Exposure + Low Empowerment → "AI-Resistant" (physical, minimal AI impact)
    """
    high_exp = exposure >= 6
    high_emp = pm >= 5.5

    if high_exp and high_emp:
        return "AI Power Users"
    elif not high_exp and high_emp:
        return "AI-Enhanced Specialists"
    elif high_exp and not high_emp:
        return "Automation Risk"
    else:
        return "AI-Resistant"


def main():
    # Load data
    occupations = load_occupations("occupations.csv")
    exposure_data = load_exposure_scores("scores.json")

    # Pre-compute all pays for percentile scoring
    all_pays = [o['pay'] for o in occupations if o['pay'] is not None and o['pay'] > 0]

    results = []
    stats = {"total": 0, "matched": 0, "quadrants": {}}

    for occ in occupations:
        slug = occ['slug']

        # Get exposure score
        exp_data = exposure_data.get(slug)
        if not exp_data:
            print(f"  SKIP: {occ['title']} (no exposure score)")
            continue

        exposure = exp_data['exposure']
        exposure_rationale = exp_data.get('rationale', '')

        # Compute component scores
        edu_score = compute_education_score(occ['education'])
        pay_score = compute_pay_score(occ['pay'], all_pays)

        # Compute empowerment scores
        pm, vp, digital_score, complexity_score = compute_empowerment_scores(
            occ, exposure, edu_score, pay_score
        )

        # Generate profile and quadrant
        profile = generate_profile(occ, pm, vp)
        quadrant = compute_quadrant(exposure, pm)

        # Build result record
        record = {
            "title": occ['title'],
            "slug": slug,
            "category": occ['category'],
            "pay": occ['pay'],
            "jobs": occ['jobs'],
            "outlook": occ['outlook'],
            "outlook_desc": occ['outlook_desc'],
            "education": occ['education'],
            "url": occ['url'],
            # Karpathy's score
            "exposure": exposure,
            "exposure_rationale": exposure_rationale,
            # New empowerment scores
            "ai_productivity_multiplier": pm,
            "ai_value_premium": vp,
            "digital_score": digital_score,
            "complexity_score": complexity_score,
            "quadrant": quadrant,
            "valuable_profile": profile,
        }
        results.append(record)

        stats["total"] += 1
        stats["quadrants"][quadrant] = stats["quadrants"].get(quadrant, 0) + 1

    # Sort by AI productivity multiplier descending
    results.sort(key=lambda x: x['ai_productivity_multiplier'], reverse=True)

    # Save output
    output_path = "site/empowerment_data.json"
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)

    # Print summary
    print(f"\n{'='*60}")
    print(f"AI Empowerment Scoring Complete")
    print(f"{'='*60}")
    print(f"Total occupations scored: {stats['total']}")
    print(f"\nQuadrant Distribution:")
    for q, count in sorted(stats['quadrants'].items(), key=lambda x: -x[1]):
        pct = count / stats['total'] * 100
        print(f"  {q}: {count} ({pct:.0f}%)")

    # Top 20 most empowered
    print(f"\n{'─'*60}")
    print(f"Top 20 Most AI-Empowered Occupations:")
    print(f"{'─'*60}")
    for r in results[:20]:
        print(f"  PM={r['ai_productivity_multiplier']:4.1f}  VP={r['ai_value_premium']:4.1f}  "
              f"Exp={r['exposure']:2d}  {r['title']}")

    # Bottom 10
    print(f"\n{'─'*60}")
    print(f"10 Least AI-Empowered Occupations:")
    print(f"{'─'*60}")
    for r in results[-10:]:
        print(f"  PM={r['ai_productivity_multiplier']:4.1f}  VP={r['ai_value_premium']:4.1f}  "
              f"Exp={r['exposure']:2d}  {r['title']}")

    # Interesting cases: high exposure but low empowerment
    print(f"\n{'─'*60}")
    print(f"Automation Risk (High Exposure, Low Empowerment):")
    print(f"{'─'*60}")
    at_risk = [r for r in results if r['quadrant'] == 'Automation Risk']
    at_risk.sort(key=lambda x: x['exposure'], reverse=True)
    for r in at_risk[:15]:
        print(f"  Exp={r['exposure']:2d}  PM={r['ai_productivity_multiplier']:4.1f}  {r['title']}")

    print(f"\nOutput saved to: {output_path}")


if __name__ == "__main__":
    main()
