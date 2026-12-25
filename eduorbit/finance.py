"""EduOrbit 3D — College Cost, Scholarship & Loan ROI Financial Engine (Cosmo Hacks 2026 + GradBuddy)."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass
class CollegeOffer:
    name: str
    tuition_per_year: float
    housing_books_per_year: float
    grants_scholarships_per_year: float
    family_work_per_year: float
    years: int = 4
    loan_apr_percent: float = 5.5
    subsidized_ratio: float = 0.45
    expected_starting_salary: float = 68000.0
    repayment_years: int = 10


def monthly_amortization(principal: float, annual_rate: float, years: int) -> float:
    """Exact compound amortization formula: M = P * r*(1+r)^n / ((1+r)^n - 1)."""
    if principal <= 0 or years <= 0:
        return 0.0
    n = years * 12
    r = annual_rate / 12.0
    if r == 0:
        return principal / n
    factor = (1.0 + r) ** n
    return principal * (r * factor) / (factor - 1.0)


def analyze_college_offer(offer: CollegeOffer) -> dict[str, Any]:
    """Compute true 4-year net cost, in-school unsubsidized accrual, repayment schedule & ROI."""
    sticker_annual = offer.tuition_per_year + offer.housing_books_per_year
    net_annual = max(0.0, sticker_annual - offer.grants_scholarships_per_year)
    annual_borrow = max(0.0, net_annual - offer.family_work_per_year)
    apr = max(0.0, offer.loan_apr_percent) / 100.0
    sub_ratio = min(1.0, max(0.0, offer.subsidized_ratio))

    total_principal = 0.0
    in_school_interest = 0.0
    yearly_breakdown: list[dict[str, Any]] = []

    for yr in range(1, offer.years + 1):
        sub_part = annual_borrow * sub_ratio
        unsub_part = annual_borrow * (1.0 - sub_ratio)
        # Unsubsidized portion accrues simple interest for remaining years until graduation.
        years_accruing = (offer.years - yr) + 0.5
        accrued = unsub_part * apr * years_accruing
        total_principal += sub_part + unsub_part
        in_school_interest += accrued
        yearly_breakdown.append(
            {
                "year": yr,
                "sticker_cost": round(sticker_annual, 2),
                "grants": round(offer.grants_scholarships_per_year, 2),
                "family_work": round(offer.family_work_per_year, 2),
                "borrowed": round(annual_borrow, 2),
                "accrued_interest": round(accrued, 2),
            }
        )

    balance_at_grad = total_principal + in_school_interest
    monthly_payment = monthly_amortization(balance_at_grad, apr, offer.repayment_years)
    total_repaid = monthly_payment * offer.repayment_years * 12
    total_interest_paid = max(0.0, total_repaid - total_principal)

    # Accelerated repayment scenario (+$150/mo extra)
    accel_months = 0
    bal = balance_at_grad
    r = apr / 12.0
    accel_pay = monthly_payment + 150.0 if balance_at_grad > 0 else 0.0
    accel_total = 0.0
    while bal > 0.01 and accel_months < 600:
        interest_m = bal * r
        pay = min(bal + interest_m, accel_pay)
        bal = bal + interest_m - pay
        accel_total += pay
        accel_months += 1

    # Debt-to-income health check (standard rule: total debt <= starting salary, payment <= 10% gross monthly)
    monthly_gross = offer.expected_starting_salary / 12.0
    payment_to_income_pct = (monthly_payment / monthly_gross * 100.0) if monthly_gross > 0 else 0.0
    debt_to_salary_ratio = (balance_at_grad / offer.expected_starting_salary) if offer.expected_starting_salary > 0 else 0.0

    # Estimated years to break even vs. baseline high-school earnings ($36,000/yr)
    annual_earnings_lift = max(1.0, offer.expected_starting_salary - 36000.0)
    total_out_of_pocket = (offer.family_work_per_year * offer.years) + total_repaid
    breakeven_years = round(total_out_of_pocket / annual_earnings_lift, 1)

    if balance_at_grad == 0 or (debt_to_salary_ratio <= 0.65 and payment_to_income_pct <= 8.0):
        grade = "A — Strong Financial Value"
    elif debt_to_salary_ratio <= 1.0 and payment_to_income_pct <= 12.0:
        grade = "B — Manageable With Budget"
    elif debt_to_salary_ratio <= 1.4:
        grade = "C — High Debt Burden"
    else:
        grade = "D — Dangerously Overleveraged"

    return {
        "name": offer.name,
        "sticker_total": round(sticker_annual * offer.years, 2),
        "grants_total": round(offer.grants_scholarships_per_year * offer.years, 2),
        "family_work_total": round(offer.family_work_per_year * offer.years, 2),
        "net_price_total": round(net_annual * offer.years, 2),
        "principal_borrowed": round(total_principal, 2),
        "in_school_interest": round(in_school_interest, 2),
        "balance_at_graduation": round(balance_at_grad, 2),
        "monthly_payment": round(monthly_payment, 2),
        "total_repaid": round(total_repaid, 2),
        "total_interest_paid": round(total_interest_paid, 2),
        "accelerated_months": accel_months,
        "accelerated_interest_saved": round(max(0.0, total_repaid - accel_total), 2),
        "payment_to_income_pct": round(payment_to_income_pct, 1),
        "debt_to_salary_ratio": round(debt_to_salary_ratio, 2),
        "breakeven_years": breakeven_years,
        "affordability_grade": grade,
        "yearly_breakdown": yearly_breakdown,
    }


def compare_offers(offers: list[CollegeOffer]) -> dict[str, Any]:
    """Compare multiple financial aid packages and rank by lowest true lifetime cost."""
    analyzed = [analyze_college_offer(o) for o in offers]
    ranked = sorted(analyzed, key=lambda x: x["total_repaid"] + x["family_work_total"])
    best = ranked[0] if ranked else None
    worst = ranked[-1] if ranked else None
    max_savings = (
        round(
            (worst["total_repaid"] + worst["family_work_total"])
            - (best["total_repaid"] + best["family_work_total"]),
            2,
        )
        if best and worst
        else 0.0
    )
    return {
        "best_value": best["name"] if best else "",
        "max_lifetime_savings": max_savings,
        "offers": analyzed,
        "ranked_names": [r["name"] for r in ranked],
    }


def default_scenarios() -> list[dict[str, Any]]:
    return [
        asdict(
            CollegeOffer(
                name="In-State Public University",
                tuition_per_year=11800,
                housing_books_per_year=13200,
                grants_scholarships_per_year=9500,
                family_work_per_year=6500,
                loan_apr_percent=5.5,
                expected_starting_salary=68000,
            )
        ),
        asdict(
            CollegeOffer(
                name="Private STEM University (Merit Aid)",
                tuition_per_year=54000,
                housing_books_per_year=16000,
                grants_scholarships_per_year=34000,
                family_work_per_year=8000,
                loan_apr_percent=6.8,
                expected_starting_salary=82000,
            )
        ),
        asdict(
            CollegeOffer(
                name="Community College -> State Transfer",
                tuition_per_year=7600,
                housing_books_per_year=9800,
                grants_scholarships_per_year=7200,
                family_work_per_year=6500,
                loan_apr_percent=5.0,
                expected_starting_salary=66000,
            )
        ),
    ]
