"""Reviewed observations for the 11 December 2026 public snapshot."""
DATE = "2026-12-11"
SOURCES = {}
ENTITIES = {}
FUNDS = []

def source(key, publisher, title, url, date=None, tier=1):
    SOURCES[key] = dict(publisher=publisher, title=title, url=url, published=date, retrieved=DATE, tier=tier)

def entity(key, name, source_id, building=None, address=None, registration=None, coords=None):
    ENTITIES[key] = dict(name=name, source=source_id, building=building, address=address,
                         registration=registration, lat=coords[0] if coords else None,
                         lon=coords[1] if coords else None, coordinate_source="pragya" if coords else None,
                         coordinate_confidence="Building matched to the registered-office filing" if coords else None)

def fund(id, name, fme, category, exposure, strategy, source_id, **terms):
    fields = dict(name=name, category=category, exposure=exposure, strategy=strategy)
    for key in ("currency", "share_class", "minimum", "manager", "track_years", "benchmark", "ter",
                "fee_basis", "management_fee", "performance_fee", "expenses", "lock_months", "redemption",
                "exit_load", "resident", "nri", "status", "tax", "performance", "nav", "launch", "aum",
                "risk", "detailed"):
        fields[key] = terms.get(key)
    evidence = {key: [source_id, "Scheme overview / key terms"] for key, value in fields.items() if value is not None
                and key != "detailed"}
    evidence.update(terms.get("evidence", {}))
    FUNDS.append(dict(id=id, fme=fme, fields=fields, evidence=evidence, conflicts=terms.get("conflicts", [])))

def ret(value, benchmark, date, basis, period="Since inception"):
    return dict(value=value, benchmark=benchmark, as_of=date, basis=basis, period=period)

def nav(value, date, basis="Subscription NAV in USD"):
    return dict(value=value, as_of=date, basis=basis)

P = "PPFAS Alternate Asset Managers IFSC Private Limited"
H = "HDFC AMC International (IFSC) Limited"
D = "DSP Fund Managers IFSC Private Limited"
J = "Jio BlackRock International AMC (IFSC) Private Limited"
E = "Edelweiss Asset Management Limited (IFSC Branch)"
M = "Marcellus Investment Managers Private Limited (IFSC Branch)"
T = "Tata Asset Management Private Limited (IFSC Branch)"
N = "NJ Asset Management Private Limited (IFSC Branch)"
S = "Sundaram Asset Management (IFSC)"
MA = "Mirae Asset Investment Managers (India) Private Limited (IFSC Branch)"
A = "Aditya Birla Sun Life AMC International (IFSC) Limited"
source("ifsca", "IFSCA", "Fund management index and entity directory", "https://ifsca.gov.in/Pages/Contents/Fund_Management")
source("directory", "IFSCA", "Registered entity directory", "https://ifsca.gov.in/DirectoryList/index/WjAqecTyyxw=")
source("regs", "IFSCA", "Fund Management Regulations 2025, consolidated through 10 September 2026", "https://ifsca.gov.in/Legal/Index?MId=diVxDOgoB5U%3D", "2026-09-14")
source("bulletin", "IFSCA", "Q2 FY 2026–27 bulletin, fund management and Table 29", "https://ifsca.gov.in/CommonDirect/ViewFile?fileName=Q2_2026_27_IFSCA_Bulletin_Final_PDF_20261130_0555.pdf&id=fc2cfb582037f82d92801abc77272acc#page=61", "2026-11-30")
source("rbi", "Reserve Bank of India", "Master Direction – Liberalised Remittance Scheme", "https://www.rbi.org.in/scripts/BS_ViewMasterDirections.aspx?id=10192")
source("rbi-ifsc", "Reserve Bank of India", "Remittances to IFSCs under LRS", "https://www.rbi.org.in/scripts/FS_Notification.aspx?Id=12699", "2024-07-10")
source("tcs", "Income Tax Department", "Budget 2026 explanatory memorandum – TCS under LRS", "https://www.incometaxindia.gov.in/documents/81799/11848482/memo-2026.pdf/fe530cfa-9c49-fc5c-4bfa-fc96fd5e7b7a?t=1770008674037#page=51", "2026-02-01")
source("pp", P, "November 2026 direct outbound factsheet", "https://s3.ap-south-1.amazonaws.com/gift.ppfas.com.media/factsheets/2026/outbound_november_2026_direct_2.pdf", "2026-11-30")
source("pp-live", P, "Outbound fund terms and investor FAQ", "https://gift.ppfas.com/product/outbound/", tier=2)
source("pp-world", P, "All Countries World FoF – product page", "https://gift.ppfas.com/product/outbound/parag_parikh_ifsc_all_countries_world_fof/", tier=2)
source("pp-ex", P, "World Ex-USA FoF – product page", "https://gift.ppfas.com/product/outbound/parag_parikh_ifsc_world_ex_usa_fof/", tier=2)
source("pp-in", P, "Parag Parikh India Flexi Cap Fund terms", "https://gift.ppfas.com/product/invest-in-india/parag-parikh-india-flexicap-fund/", tier=2)
source("hd-dev", H, "Developed Markets Equity Fund – Class A October factsheet", "https://cms.hdfcinternational.com/sites/default/files/2026-11/factsheet_hdfc_international_developed_markets_equity_fund_class_a_oct_26.pdf#page=1", "2026-10-31")
source("hd-em", H, "Emerging Markets Equity Fund – Class A September factsheet", "https://cms.hdfcinternational.com/sites/default/files/2026-10/factsheet_hdfc_international_em_equity_fund_class_a_sep_26.pdf#page=1", "2026-09-30")
source("hd-terms", H, "Class A outbound fund terms and liquidity", "https://cms.hdfcinternational.com/sites/default/files/2026-10/hdfc_international_dm_em_presentation_sept_2026_class_a_1.pdf#page=22", tier=2)
source("hd-tax", H, "Outbound retail fund investment and tax FAQ", "https://cms.hdfcinternational.com/sites/default/files/2026-10/faqs-retail_fund_investment_other_matters_0.pdf")
source("hd-in", H, "Official inbound funds and IFSC office", "https://www.hdfcinternational.com/", tier=2)
source("hd-in-cat", H, "Fund structure overview – inbound and outbound", "https://cms.hdfcinternational.com/sites/default/files/2026-10/hdfc_international_dm_em_presentation_sept_2026_class_a_1.pdf#page=30", tier=2)
source("dsp", D, "DSP Global Equity Fund terms and FAQ", "https://giftcity.dspim.com/global-investing", tier=2)
source("dsp-perf", D, "Performance highlights and fund manager", "https://giftcity.dspim.com/global-investing/dgeq/global-investing", tier=2)
source("pragya", D, "2024–25 annual return (MGT-7) – registered office coordinates", "https://giftcity.dspim.com/assets/cms-content/page/pdf/annual_return_for_financialyear_2024-25.pdf#page=1")
source("jio", J, "Advantage World Equity Fund direct plan", "https://giftcity.jioblackrockamc.com/funds/jioblackrock-advantage-world-equity-fund-ifsc-direct-plan", tier=2)
source("jio-nav", J, "IFSC homepage – direct TER and NAV", "https://giftcity.jioblackrockamc.com/", tier=2)
source("ed", E, "Greater China Equity Fund offer document", "https://www.edelweissmf.com/Files/Gift-City/docs/Offer%20Document_EGCEF_V1.pdf", "2026-06")
source("ed-fact", E, "Greater China Equity Fund March factsheet", "https://www.edelweissmf.com/Files/Gift-City/Factsheet_EGCEF%20March%202026.pdf#page=1", "2026-03")
source("ed-load", E, "Exit-load addendum", "https://www.edelweissmf.com/Files/Gift-City/May%2001%202026%20-%20Change%20in%20Exit%20Load%20and%20Minimum%20number%20of%20Investors.pdf#page=1", "2026-04-28")
source("mar", M, "Marcellus Global Equities Fund – retail product and FAQ", "https://marcellus.in/portfolio-management-services/marcellus-global-equities-fund/", tier=2)
source("mar-off", M, "Marcellus Global Equities Fund offer document", "https://marcellus.in/wp-content/uploads/gift-retail/Offer%20Document_Marcellus%20Global%20Equities%20Fund.pdf")
source("tata", T, "Tata GIFT City product and documents", "https://www.tatamutualfund.com/ifsc-gift-city", tier=2)
source("nj", N, "NJ India Opportunities – product terms", "https://www.njmutualfund.com/njgiftcity/njiof", tier=2)
source("nj-fact", N, "July 2026 factsheet – key terms", "https://www.njmutualfund.com/njmutualfundws/api/giftcity/download/NJ-India-Opportunities-Fund---July26-Factsheet-20260909105329.pdf#page=3", "2026-07-31")
source("sund", S, "Sundaram India Mid Cap – GIFT October direct factsheet", "https://www.sundarammutual.com/pdf2/2026/Gift_City/India_Midcap_Gift_City_Fund_FactSheet_Direct_Oct_2026.pdf#page=1", "2026-10-31")
source("mirae", MA, "Mirae Asset Global Allocation Fund", "https://www.miraeassetmf.co.in/mirae-asset-global-allocation-fund", tier=2)
source("mirae-address", "IFSCA", "32nd SEZ Unit Approval Committee minutes, Mirae office", "https://ifsca.gov.in/Document/Developments/32nd_UAC_Minutes_of_the_Meeting.pdf#page=18")
source("absl", A, "Q2 FY27 investor presentation, international products", "https://mutualfund.adityabirlacapital.com/-/media/bsl/files/resources/shareholderfinancials/2026/q2-fy27/abslamc-investor-presentation_q2-fy27_final.pdf#page=16", tier=2)
source("leads", "Federal Bank", "GIFT City product deck – outbound discovery", "https://www.federal.bank.in/documents/d/guest/gift-city-product-deck-november#page=38", tier=2)

pragya = (23.16213, 72.684143)
entity("ppfas", P, "pp-live", "Pragya II · 15C1", "412, Pragya II, Block 15C1, Road 11, GIFT City, Gandhinagar", coords=pragya)
entity("hdfc", H, "hd-in", "FLEXONE · 15C2", "902 (Office-2), Ninth Floor, FLEXONE, Block 15, GIFT SEZ, Gandhinagar")
entity("dsp", D, "dsp", "Pragya II · 15C1", "508–509, Fifth Floor, Pragya II, Block 15C1, GIFT SEZ, Gandhinagar", "IFSCA/FME/III/2023-24/021", pragya)
entity("jio", J, "jio", "Pragya Accelerator II · 15B", "Units 240 and 243, First Floor, Pragya Accelerator II, Building 15B, GIFT SEZ", "FDM2026FMR1047")
entity("edelweiss", E, "ed", "Pragya II · 15C1", "503, Fifth Floor, Pragya II, Block 15C1, GIFT SEZ", "FDM2025FMR0792", pragya)
entity("marcellus", M, "mar-off", "Hiranandani Signature · 13B", "Units 431–432, Fourth Floor, The Signature, Block 13B, GIFT SEZ", "IFSCA/FME/III/2022-23/037")
entity("tata", T, "tata", registration="FDM2025FMR0789")
entity("nj", N, "nj-fact", registration="IFSCA/FME/III/2024-25/119")
entity("sundaram", S, "sund")
entity("mirae", MA, "mirae-address", "Hiranandani Signature · 13B", "Unit 528, Fifth Floor, Hiranandani Signature, Block 13B, GIFT SEZ")
entity("absl", A, "absl")

tax_fund = "Fund-level tax provisioning disclosed. Check the applicable redemption NAV, reporting and remittance TCS."
retail = "Open-ended retail"
live = "Live disclosures"
for id, suffix, bmk, ter, max_ter, val, base, nav_value, page in [
    ("sp500", "S&P 500", "S&P 500 Net Total Return Index", .35, .40, 11.11, 13.48, 111.1051, "First scheme section"),
    ("nasdaq", "Nasdaq 100", "Nasdaq 100 Notional Net Total Return Index", .50, .55, 10.10, 13.56, 110.1031, "Second scheme section")
]:
    fund(id, f"Parag Parikh IFSC {suffix} Fund of Fund", "ppfas", retail, "US-led",
         f"Passive ETF feeder tracking {bmk}", "pp", currency="USD", share_class="Direct", minimum=500,
         manager="Akshay Falgunia", benchmark=bmk, ter=ter, fee_basis="Actual TER including underlying ETF",
         lock_months=0, redemption="Daily valuation. Confirm dealing cut-off with AMC.", exit_load="Nil",
         resident=True, status=live, tax=tax_fund, risk="Equity drawdowns and USD/INR. Nasdaq adds growth and sector concentration." if id=="nasdaq"
         else "US large-cap, mega-cap concentration and USD/INR exposure.",
         performance=ret(val, base, "2026-11-30", "Fund long-term post-tax. Benchmark net total return."),
         nav=nav(nav_value,"2026-11-30"), detailed=True,
         evidence={**{k:["pp",page] for k in ("manager","minimum","ter","lock_months","exit_load","performance","nav")},
                   "redemption":["pp-live", "NAV and dealing terms"],"tax":["pp-live","Taxation and redemptions"]},
         conflicts=[dict(field="ter", sources=["pp","pp-live"], note=f"{ter:.2f}% actual all-in versus {max_ter:.2f}% published maximum. Different bases, so both can be true.")])

for id, market, bench, doc, val, base, return_date, level, nav_value, underlying in [
    ("hdfc-dev","Developed Markets","MSCI World Net Total Return","hd-dev",-2.4,-2.4,"2026-10-30","Broad international",97.5888,.06),
    ("hdfc-em","Emerging Markets","MSCI Emerging Markets Net Total Return","hd-em",-.37,-.76,"2026-09-30","Emerging markets",99.5763,.15),
]:
    fund(id,f"HDFC International – {market} Equity Fund","hdfc",retail,level,f"Passive FoF tracking {bench}",doc,
         currency="USD",share_class="Class A (Direct)",minimum=5000,benchmark=bench,ter=.50,
         fee_basis=f"Feeder TER; cited underlying ETF TER +{underlying:.2f}% separately",
         lock_months=0,redemption="Every business day",exit_load="2% before 1 year; 1% in year two; nil thereafter",
         resident=True,status=live,tax=tax_fund,launch="2026-08-27",
         performance=ret(val,base,return_date,"Fund post-expense and pre-tax. Period as reported."),nav=nav(nav_value,return_date),
         risk="Unhedged INR exposure, equity drawdown and index concentration. Confirm exact share-class hedge terms."
         if id=="hdfc-dev" else "Emerging-market equity, country and currency concentration.",
         detailed=True,evidence={"resident":["hd-tax","Q3–8"],"lock_months":["hd-terms","Key terms table"],
         "tax":["hd-tax","Q12–17"],"ter":[doc,"Fund structure and separate underlying fund terms"],
         "fee_basis":[doc,"Fund structure and separate underlying fund terms"]})

fund("dsp-global","DSP Global Equity Fund","dsp",retail,"Broad international","Active direct global stock selection","dsp",
     currency="USD",share_class="Class B (Direct)",minimum=5000,manager="Giriraj Bissa",track_years=18,benchmark="MSCI ACWI",
     ter=1.0,fee_basis="Direct TER cap",redemption="Daily NAV; confirm cash settlement",exit_load="1% within 24 months; nil after",
     resident=True,status=live,tax=tax_fund,launch="2025-09-18",performance=ret(-9.48,12.01,"2026-10-30","Publisher performance highlights; tax basis unspecified."),
     risk="Active stock selection, concentration and currency risk.",detailed=True,
     evidence={k:["dsp-perf","Performance highlights / fund manager biography"] for k in ("manager","track_years","performance","launch")})

fund("jio-world","JioBlackRock Advantage World Equity Fund (IFSC)","jio",retail,"Broad international",
     "Systematic developed-market equity feeder","jio",currency="USD",share_class="Direct",minimum=5000,manager="Keyur Charola",
     ter=.50,fee_basis="Actual feeder TER; confirm underlying share-class fees",exit_load="Nil",resident=True,status=live,
     tax="Issuer describes fund-level handling. Confirm redemption NAV and reporting.",nav=nav(99.5081,"2026-12-09"),
     risk="Active systematic model risk, developed-market equity and currency exposure.",detailed=True,
     evidence={k:["jio-nav","Direct plan fee, dealing and eligibility disclosures"] for k in ("ter","fee_basis","nav","resident","tax")})

fund("edel-china","Edelweiss Greater China Equity Fund","edelweiss",retail,"Greater China","Feeder to JPMorgan Funds – Greater China Fund","ed",
     currency="USD",share_class="Direct",minimum=5000,management_fee=.50,expenses="Operating expenses up to 0.30% p.a.",
     exit_load="2% through day 395; 1% through day 760; nil thereafter for transactions covered by addendum",
     nav=nav(9.6013,"2026-03-31","March factsheet direct NAV"),status="Launched; confirm subscriptions",
     risk="Greater China geographic and policy concentration.",detailed=True,
     evidence={**{k:["ed-fact","March factsheet – direct plan"] for k in ("minimum","share_class","management_fee","expenses","nav")},
               "exit_load":["ed-load","Clause 1"]},
     conflicts=[dict(field="exit_load",sources=["ed-fact","ed-load"],note="March sheet used 1% through 25 months. The prospective addendum gives the newer schedule for covered subscriptions.")])

fund("mar-global","Marcellus Global Equities Fund","marcellus",retail,"Broad international","Concentrated active global stock selection","mar",
     currency="USD",share_class="Class A (Direct)",minimum=5000,ter=1.25,fee_basis="Direct TER cap, excludes trading and related costs",
     exit_load="2% within 24 months",resident=True,nri=True,status="Launched; confirm subscriptions",tax=tax_fund,
     risk="Concentrated high-conviction equity and currency exposure.",detailed=True)

fund("pp-india","Parag Parikh India Flexi Cap Fund","ppfas",retail,"India inbound","Feeder to Parag Parikh Flexi Cap Fund","pp-in",
     currency="USD",minimum=10000,redemption="Daily NAV",lock_months=0,exit_load="2% through day 365; 1% through day 730; nil after",
     status="Official product page",detailed=True)

for id, name, strategy in [
    ("hd-flexi","HDFC India Flexi Cap Fund","Domestic flexi-cap feeder"),
    ("hd-mid","HDFC India Mid-Cap Opportunities Fund","Domestic mid-cap feeder"),
    ("hd-small","HDFC India Small Cap Fund","Domestic small-cap feeder"),
    ("hd-nifty","HDFC India NIFTY 50 Fund","Feeder to HDFC NIFTY 50 ETF"),
    ("hd-balance","HDFC India Balanced Advantage Fund","Domestic dynamic asset allocation feeder"),
    ("hd-diverse","HDFC India Diversified Equity FOF","Domestic diversified equity FoF feeder"),
]:
    fund(id,name,"hdfc","Category III AIF","India inbound",strategy,"hd-in",
         status="Official product page",evidence={"category":["hd-in-cat","Fund structure overview"]})

fund("sund-mid","Sundaram India Mid Cap – GIFT","sundaram","IFSC feeder","India inbound","Feeder to Sundaram Mid Cap Fund","sund",
     currency="USD",minimum=5000,share_class="Direct",manager="Saurabh Kapadia",benchmark="Nifty Mid Cap 150 TRI",
     exit_load="2% within 12 months; 1% beyond 12 through 24 months",
     performance=ret(1.83,2.79,"2026-10-31","USD, as reported"),nav=nav(10.1828,"2026-10-31"),status="Official factsheet",detailed=True)
fund("tata-india","Tata India Dynamic Equity Fund (IFSC)","tata",retail,"India inbound","Equity exposure via mutual funds and ETFs","tata",
     currency="USD",minimum=500,manager="Aditya Shanker",exit_load="Nil per product page",status="Official product page",detailed=True)
fund("nj-india","NJ India Opportunities Fund","nj",retail,"India inbound","Feeder to NJ Flexi Cap Fund","nj-fact",
     currency="USD",minimum=10000,manager="Kelvin Koyani",benchmark="Nifty 500 TRI (USD)",exit_load="1% through day 365; nil after",
     nav=nav(9.22,"2026-07-31","July factsheet NAV"),status="Official factsheet",detailed=True)
fund("mirae","Mirae Asset Global Allocation Fund","mirae","Restricted Category III AIF","Broad international",
     "Closed-ended allocation to overseas broad-market and thematic equity ETFs","mirae",status="Official product page; confirm subscriptions",
     resident=True,risk="Restricted scheme with a closed-ended structure. Confirm the applicable ticket and redemption rules.")
fund("pp-world","Parag Parikh IFSC All Countries World Fund of Fund","ppfas","Announced product","Broad international",
     "All-countries world FoF","pp-world",status="Coming soon")
fund("pp-ex","Parag Parikh IFSC World Ex-USA Fund of Fund","ppfas","Announced product","International ex-US",
     "World ex-USA FoF","pp-ex",status="Coming soon")
fund("absl-growth","ABSL India Growth Fund","absl","Retail scheme","India inbound","India growth strategy","absl",status="Official presentation; confirm launch and terms")
fund("absl-flexi","ABSL Flexi Cap Fund (IFSC)","absl","IFSC fund","India inbound","India flexi-cap strategy","absl",status="Official presentation; confirm launch and terms")

source("jio-off", J, "Advantage World Equity Fund offer document", "https://cdnstorage-ddh3hqhvg3gyedd9.a02.azurefd.net/brcms/offerdocum-mvj3b2lf-0de9c4.pdf")
source("hdfc-manager", "Zenith Finserve", "HDFC developed markets launch note – named portfolio manager", "https://zenithfinancialmanagement.com/news/hdfc-international-developed-markets-equity-fund-nfo-details-review/", tier=3)
source("dsp-off", D, "DSP Global Equity Fund offer document", "https://giftcity.dspim.com/assets/cms-content/product/offer-document-dsp-global-equity-fund.pdf")

def enrich(id, **changes):
    row = next(f for f in FUNDS if f["id"] == id)
    for key, (value, doc, where) in changes.items():
        row["fields"][key] = value
        row["evidence"][key] = [doc, where]

enrich("hdfc-dev", manager=("Yash Sanghani (reported; confirm with issuer)", "hdfc-manager", "Fund manager"))
enrich("jio-world", track_years=(12, "jio-off", "PDF page 18 – at least 12 years reported"),
       benchmark=("No scheme benchmark; master references MSCI World", "jio-off", "PDF page 58"),
       redemption=("Every business day before the dealing cut-off", "jio-off", "PDF pages 36 and 59"),
       fee_basis=("Actual feeder TER; confirm underlying actual. Offer cap 1.25% inclusive / 0.85% feeder-only.", "jio-off", "PDF page 43"))
enrich("dsp-global", redemption=("Every business day, subject to cut-off and cash availability", "dsp-off", "Section V, §14 and Glossary (Redemption Day)"))
enrich("edel-china", manager=("Ajitkumar Paudel (March factsheet)", "ed-fact", "Fund manager"),
       benchmark=("MSCI Golden Dragon Index", "ed-fact", "Benchmark"))
enrich("mirae", currency=("USD", "mirae", "Minimum subscription"), minimum=(151000, "mirae", "Minimum subscription"),
       minimum_accredited=(10000, "mirae", "Minimum subscription"), nri=(True, "mirae", "Target investors"))

for id, page, index, issuer_note in [
    ("hd-flexi",33,"Nifty 500 TR","Large, mid and small-cap exposure"),
    ("hd-mid",34,"Nifty Mid Cap 150 TR","Mid-cap concentration"),
    ("hd-small",35,"S&P BSE 250 Small Cap TR","Small-cap concentration"),
]:
    doc = "bank-" + id
    source(doc, "Federal Bank", "November GIFT City deck – " + id,
           f"https://www.federal.bank.in/documents/d/guest/gift-city-product-deck-november#page={page}", tier=2)
    enrich(id, currency=("USD",doc,"Key facts"), minimum=(150000,doc,"Key facts"),
           ter=(1.35,doc,"Key facts"), fee_basis=("Bank deck quotes TER; confirm share class and fee layering",doc,"Key facts"),
           exit_load=("1% before 12 months; nil thereafter",doc,"Key facts"),
           resident=(False,doc,"Permitted geographies"), nri=(True,doc,"Permitted geographies, subject to country"),
           benchmark=(f"Master reference: {index}",doc,"Master performance table"),
           risk=(issuer_note,doc,"Product strategy"))
    next(f for f in FUNDS if f["id"] == id)["fields"]["detailed"] = True
