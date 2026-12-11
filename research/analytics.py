"""Deterministic analytics. Rates are decimals unless a function says otherwise."""
from datetime import date
from math import isfinite, sqrt
from statistics import mean, stdev, covariance, variance

def absolute_return(start, end):
    if not (isfinite(start) and isfinite(end) and start > 0 and end >= 0):
        raise ValueError("Positive starting value and nonnegative ending value required")
    return end / start - 1

def cagr(start, end, years):
    if not isfinite(years) or years < 1:
        raise ValueError("Use holding-period return for periods shorter than one year")
    return (1 + absolute_return(start, end)) ** (1 / years) - 1

def _returns(values):
    return [absolute_return(a, b) for a, b in zip(values, values[1:])]

def risk_metrics(navs, periods, benchmark=None, annual_risk_free=0):
    """Caller must supply at least one year of regular, aligned, net total returns via NAV levels."""
    if not isinstance(periods, int) or periods < 2 or len(navs) < periods + 1:
        return None
    if not isfinite(annual_risk_free) or annual_risk_free <= -1:
        raise ValueError("Invalid risk-free rate")
    returns = _returns(navs)
    vol = stdev(returns) * sqrt(periods)
    risk_free = (1 + annual_risk_free) ** (1 / periods) - 1
    excess = [value - risk_free for value in returns]
    downside = sqrt(mean(min(r, 0) ** 2 for r in excess)) * sqrt(periods)
    peaks = [max(navs[:i + 1]) for i in range(len(navs))]
    metrics = {"volatility": vol, "sharpe": mean(excess) * periods / vol if vol else None,
               "sortino": mean(excess) * periods / downside if downside else None,
               "max_drawdown": min(absolute_return(peak, nav) for peak, nav in zip(peaks, navs))}
    if benchmark is not None:
        if len(benchmark) != len(navs):
            raise ValueError("Benchmark series must be aligned with scheme NAVs")
        index = _returns(benchmark)
        active = [a - b for a, b in zip(returns, index)]
        tracking = stdev(active) * sqrt(periods)
        index_variance = variance(index)
        beta = covariance(returns, index) / index_variance if index_variance else None
        metrics.update(beta=beta, alpha=(mean(excess) - beta * (mean(index) - risk_free)) * periods if beta is not None else None,
                       tracking_error=tracking, information_ratio=mean(active) * periods / tracking if tracking else None,
                       benchmark_relative=absolute_return(navs[0], navs[-1]) - absolute_return(benchmark[0], benchmark[-1]))
    return metrics

def xirr(cash_flows):
    """ACT/365, bracketed root for conventional cash flows. None for ambiguous/unbracketed IRRs."""
    flows = sorted((date.fromisoformat(day), amount) for day, amount in cash_flows)
    if any(not isfinite(amount) for _, amount in flows):
        raise ValueError("Invalid cash flow")
    flows = [(day, amount) for day, amount in flows if amount]
    if len(flows) < 2 or len({day for day, _ in flows}) < 2:
        return None
    changes = sum((a < 0) != (b < 0) for (_, a), (_, b) in zip(flows, flows[1:]))
    if changes != 1:
        return None
    times = [((day - flows[0][0]).days / 365, value) for day, value in flows]
    def discounted(rate):
        return sum(value / (1 + rate) ** years for years, value in times)
    low, high = -.999, 100
    if (discounted(low) > 0) == (discounted(high) > 0):
        return None
    for _ in range(100):
        mid = (low + high) / 2
        if (discounted(low) > 0) == (discounted(mid) > 0):
            low = mid
        else:
            high = mid
    return (low + high) / 2

def scenario(rate, fee, fx, years, tax):
    """Annual fund return, annual fee, annual INR/USD change, years, tax on positive terminal USD gain."""
    if not all(map(isfinite, (rate, fee, fx, years, tax))) or not (
        rate >= -1 and 0 <= fee < 1 and fx > -1 and 0 < years <= 50 and 0 <= tax <= 1
    ):
        raise ValueError("Invalid scenario assumptions")
    usd = ((1 + rate) * (1 - fee)) ** years
    after_tax = usd - max(0, usd - 1) * tax
    return {"usd_return": after_tax - 1, "inr_return": after_tax * (1 + fx) ** years - 1}

def private_multiples(paid_in, distributed, residual):
    if not all(map(isfinite, (paid_in, distributed, residual))) or paid_in <= 0 or min(distributed, residual) < 0:
        raise ValueError("Positive paid-in capital and nonnegative distributions and residual required")
    return {"dpi": distributed / paid_in, "rvpi": residual / paid_in, "tvpi": (distributed + residual) / paid_in}
