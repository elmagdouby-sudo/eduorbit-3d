# EduOrbit 3D

**Interactive 3D College Cost, Scholarship & Loan ROI Simulator for High School Students**

Built for **Cosmo Hacks 2026** (**Middle/High School Division, Ages 13–18** — *Tech for Student & Community Life* + **GradBuddy Special Cash Track** for helping students make informed decisions about paying for education).

## What EduOrbit 3D Does
- **Interactive 3D Education Funding Universe:** Draggable 3D orbital canvas where planet radii scale dynamically to Scholarships/Grants, Family/Work-Study, Subsidized Loans, and Unsubsidized Loans + Compound Interest.
- **Exact Compound Financial Engine (`eduorbit/finance.py`):** Zero-dependency Python 3.12 engine implementing exact loan amortization, in-school unsubsidized interest accrual, +$150/mo accelerated payoff interest savings, Debt-to-Salary ratio grading (A–D), and career break-even ROI years.
- **Side-by-Side Aid Offer Comparator:** Compares In-State Public, Private STEM (Merit Aid), and Community College -> State Transfer paths by **true 10-year lifetime cost**, not misleading sticker prices.

## Quickstart
```bash
python -m unittest discover -s tests -v
python -m eduorbit.server 8767
```

## Tools & AI Disclosure
- Built with Python 3.12 (stdlib only), HTML5 Canvas 3D, CSS3, Vanilla JavaScript, and GitHub Pages.
- AI disclosure: Google Gemini / Antigravity AI coding assistant assisted with code authoring and documentation; Microsoft Edge Neural TTS was used for demo narration. All financial formulas, unit tests, and live demos were verified locally.

## License
MIT License.
