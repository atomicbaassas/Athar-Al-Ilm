"""Fixed buckets for real-visitor page speed.

Bucket i counts values above EDGES[i-1] up to and including EDGES[i]. The 75th percentile
is the upper edge of the bucket that holds it, so it reads at most one bucket high:
LCP 100 ms up to 4 s (500 ms up to 10 s), INP 10 ms up to 400 ms (50 ms up to 1 s),
CLS 0.01 up to 0.3 (0.05 up to 1), coarser above. Each target is an edge, so "meets the
target" is exact. Changing an edge changes what stored indexes mean.
"""
from bisect import bisect_left

PAGES = ('home', 'learn', 'lesson', 'quran', 'hadith', 'library', 'video', 'account', 'admin', 'other')
DEVICES = ('phone', 'desktop')

# The last edge of each metric is also the highest value accepted.
EDGES = {
    'lcp': [*range(100, 4001, 100), *range(4500, 10001, 500), 15000, 20000, 30000, 60000],
    'inp': [*range(10, 401, 10), *range(450, 1001, 50), *range(1250, 3001, 250), 5000, 10000, 60000],
    'cls': [*(i / 100 for i in range(31)), *(i / 100 for i in range(35, 101, 5)), 2, 5, 10],
}


def bucket(metric, value):
    return bisect_left(EDGES[metric], value)


def p75(metric, counts):
    """counts: {bucket index: visits}. Returns {'p75': value or None, 'count': n}."""
    total = sum(counts.values())
    rank = (3 * total + 3) // 4     # ceil(0.75 * total)
    seen = 0
    for i in sorted(counts):
        seen += counts[i]
        if seen >= rank:
            return {'p75': EDGES[metric][i], 'count': total}
    return {'p75': None, 'count': 0}
