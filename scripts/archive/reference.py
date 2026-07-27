import numpy as np
import scipy.stats as stats
import pandas as pd

data = [
  {"group": "Control", "pre": 10, "post": 12, "cat": "A"},
  {"group": "Control", "pre": 11, "post": 13, "cat": "A"},
  {"group": "Control", "pre": 12, "post": 11, "cat": "B"},
  {"group": "Tx",      "pre": 10, "post": 15, "cat": "B"},
  {"group": "Tx",      "pre": 11, "post": 18, "cat": "B"},
  {"group": "Tx",      "pre": 12, "post": 17, "cat": "A"},
  {"group": "Other",   "pre": 14, "post": 14, "cat": "A"},
  {"group": "Other",   "pre": 15, "post": 15, "cat": "B"},
  {"group": "Control", "pre": 9,  "post": 10, "cat": "A"},
  {"group": "Control", "pre": 10, "post": 11, "cat": "A"},
  {"group": "Tx",      "pre": 10, "post": 16, "cat": "B"},
  {"group": "Tx",      "pre": 12, "post": 19, "cat": "B"},
  {"group": "Other",   "pre": 16, "post": 16, "cat": "C"},
  {"group": "Other",   "pre": 14, "post": 14, "cat": "C"}
]

df = pd.DataFrame(data)

# A. Descriptive
print("Descriptive pre:", df['pre'].mean(), df['pre'].std(ddof=1))
print("Descriptive post:", df['post'].mean(), df['post'].std(ddof=1))

# B. Pearson
r, p = stats.pearsonr(df['pre'], df['post'])
print("Pearson:", r, p)

# C. Spearman
rho, p_s = stats.spearmanr(df['pre'], df['post'])
print("Spearman:", rho, p_s)

# D. Independent T-Test (Welch) between Control and Tx on 'post'
post_control = df[df['group'] == 'Control']['post']
post_tx = df[df['group'] == 'Tx']['post']
t, p_t = stats.ttest_ind(post_control, post_tx, equal_var=False)
print("Ind T (Welch):", t, p_t)

# E. Paired T-Test (pre vs post)
t_p, p_p = stats.ttest_rel(df['pre'], df['post'])
print("Paired T:", t_p, p_p)

# F. ANOVA on 'post' by 'group'
post_other = df[df['group'] == 'Other']['post']
F, p_F = stats.f_oneway(post_control, post_tx, post_other)
print("ANOVA:", F, p_F)

# G. Mann-Whitney U (Control vs Tx on 'post')
u, p_u = stats.mannwhitneyu(post_control, post_tx, alternative='two-sided')
print("Mann-Whitney U:", u, p_u)

# H. Wilcoxon (pre vs post)
w, p_w = stats.wilcoxon(df['pre'], df['post'])
print("Wilcoxon:", w, p_w)

# I. Kruskal-Wallis on 'post' by 'group'
h, p_h = stats.kruskal(post_control, post_tx, post_other)
print("Kruskal-Wallis:", h, p_h)

# J. Chi-Square (group vs cat)
contingency = pd.crosstab(df['group'], df['cat'])
chi2, p_chi2, dof, ex = stats.chi2_contingency(contingency, correction=False)
print("Chi-Square:", chi2, p_chi2, dof)

