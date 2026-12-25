"""Unit tests for EduOrbit 3D college financial aid, amortization & ROI engine."""

from __future__ import annotations

import unittest

from eduorbit import CollegeOffer, analyze_college_offer, compare_offers, default_scenarios, monthly_amortization


class TestEduOrbitFinance(unittest.TestCase):
    def test_amortization_formula_accuracy(self) -> None:
        # Standard $10,000 loan at 6% APR over 10 years -> $111.02/month
        pmt = monthly_amortization(10000.0, 0.06, 10)
        self.assertAlmostEqual(pmt, 111.02, places=2)
        self.assertEqual(monthly_amortization(0.0, 0.06, 10), 0.0)

    def test_full_ride_scholarship_zero_debt(self) -> None:
        offer = CollegeOffer(
            name="Full Ride",
            tuition_per_year=30000,
            housing_books_per_year=12000,
            grants_scholarships_per_year=45000,
            family_work_per_year=0,
        )
        res = analyze_college_offer(offer)
        self.assertEqual(res["balance_at_graduation"], 0.0)
        self.assertEqual(res["monthly_payment"], 0.0)
        self.assertTrue(res["affordability_grade"].startswith("A"))

    def test_unsubsidized_in_school_interest_and_acceleration(self) -> None:
        offer = CollegeOffer(
            name="Private",
            tuition_per_year=48000,
            housing_books_per_year=14000,
            grants_scholarships_per_year=20000,
            family_work_per_year=6000,
            loan_apr_percent=6.5,
            subsidized_ratio=0.3,
            expected_starting_salary=75000,
        )
        res = analyze_college_offer(offer)
        self.assertGreater(res["in_school_interest"], 0.0)
        self.assertGreater(res["accelerated_interest_saved"], 1000.0)
        self.assertLess(res["accelerated_months"], 120)

    def test_compare_three_default_offers_ranks_best_value(self) -> None:
        offers = [CollegeOffer(**d) for d in default_scenarios()]
        cmp = compare_offers(offers)
        self.assertEqual(cmp["best_value"], "Community College -> State Transfer")
        self.assertGreater(cmp["max_lifetime_savings"], 50000.0)


if __name__ == "__main__":
    unittest.main()
