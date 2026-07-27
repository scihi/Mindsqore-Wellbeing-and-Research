import statistics
import math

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

pre = [d["pre"] for d in data]
post = [d["post"] for d in data]
print("pre mean:", statistics.mean(pre), "sd:", statistics.stdev(pre))
print("post mean:", statistics.mean(post), "sd:", statistics.stdev(post))

mean_pre = statistics.mean(pre)
mean_post = statistics.mean(post)
cov = sum((x - mean_pre)*(y - mean_post) for x,y in zip(pre, post)) / (len(pre)-1)
r = cov / (statistics.stdev(pre)*statistics.stdev(post))
print("Pearson r:", r)

post_control = [d["post"] for d in data if d["group"] == "Control"]
post_tx = [d["post"] for d in data if d["group"] == "Tx"]
mean_c = statistics.mean(post_control)
mean_t = statistics.mean(post_tx)
var_c = statistics.variance(post_control)
var_t = statistics.variance(post_tx)
n_c = len(post_control)
n_t = len(post_tx)
se = math.sqrt(var_c/n_c + var_t/n_t)
t = (mean_c - mean_t) / se
print("Welch t:", t)
