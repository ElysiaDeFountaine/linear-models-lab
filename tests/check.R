# Usage: Rscript --vanilla tests/check.R <output-directory>
# Each CSV begins with a fixed example. All inputs are synthetic.
# Uses only the standard R distribution. No data files or network needed.

args <- commandArgs(trailingOnly = TRUE)
if (length(args) != 1L || !nzchar(args[1L])) {
  stop("Usage: Rscript --vanilla tests/check.R <output-directory>")
}
out <- args[1L]
if (!dir.exists(out)) dir.create(out, recursive = TRUE)
stopifnot(dir.exists(out))
options(digits = 16, OutDec = ".")
set.seed(73129, kind = "Mersenne-Twister", normal.kind = "Inversion")
n_random <- 30L

near <- function(actual, expected, tol = 1e-9) {
  stopifnot(length(actual) == length(expected),
            all(is.finite(actual)), all(is.finite(expected)),
            all(abs(actual - expected) <= tol * (1 + abs(expected))))
}

# A. QR fits and nested-model ANOVA. A zero rank increment has no F test.
nested_f <- function(small, large) {
  if (large$rank <= small$rank || df.residual(large) <= 0L) return(NA_real_)
  if (deviance(large) <= .Machine$double.eps * max(1, deviance(small))) {
    return(NA_real_)
  }
  unname(anova(small, large)[["F"]][2L])
}

case_a <- function(x, y) {
  stopifnot(length(x) == 5L, length(y) == 5L)
  m0 <- lm(y ~ 1)
  m1 <- lm(y ~ x)
  m2 <- lm(y ~ x + I(2 * x))
  m3 <- lm(y ~ I(2 * x) + x)
  stopifnot(m0$rank == 1L, m2$rank == m1$rank, m3$rank == m1$rank,
            is.na(nested_f(m1, m2)))
  near(fitted(m2), fitted(m1))
  near(fitted(m3), fitted(m1))
  near(deviance(m2), deviance(m1))
  near(crossprod(model.matrix(m1), resid(m1)), c(0, 0))
  if (m1$rank == 2L) {
    # QR drops one redundant column. Either representative gives the same slope.
    for (m in list(m2, m3)) {
      b <- coef(m)
      b[is.na(b)] <- 0
      near(b["x"] + 2 * b["I(2 * x)"], coef(m1)[2L])
    }
  }
  c(setNames(x, paste0("x", 1:5)), setNames(y, paste0("y", 1:5)),
    rank = m1$rank, sse0 = deviance(m0), sse = deviance(m1),
    b0 = unname(coef(m1)[1L]), b1 = unname(coef(m1)[2L]),
    F = nested_f(m0, m1))
}

x0 <- -2:2
y0 <- c(1, 0, 2, 2, 5)
a0 <- case_a(x0, y0)
near(a0[11:16], c(2, 14, 4, 2, 1, 7.5))
near(resid(lm(y0 ~ x0)), c(1, -1, 0, -1, 1))
stopifnot(df.residual(lm(y0 ~ x0)) == 3L)
constant <- case_a(rep(2, 5), y0)
stopifnot(constant["rank"] == 1L, is.na(constant["F"]),
          is.na(case_a(x0, 3 + x0)["F"]))
a <- rbind(a0, t(replicate(n_random, {
  x <- round(runif(5, -2.5, 2.5), 2)
  y <- round(runif(5, -1.5, 5.5), 2)
  case_a(x, y)
})))

# B. The reference standard error is from the full regression.
z <- c(-1, -1, 1, 1)
u <- c(-1, 1, -1, 1)
v <- c(1, -1, -1, 1)
case_b <- function(a, c) {
  x <- a * z + u
  y <- 2 + 2 * x + c * z + v
  short <- lm(y ~ x)
  full <- lm(y ~ x + z)
  aux <- lm(z ~ x)
  rx <- resid(lm(x ~ z))
  ry <- resid(lm(y ~ z))
  partial <- lm(ry ~ 0 + rx)
  se <- summary(full)$coefficients["x", "Std. Error"]
  stopifnot(full$rank == 3L, df.residual(full) == 1L,
            df.residual(partial) == 3L)
  near(coef(partial), coef(full)["x"])
  near(resid(partial), resid(full))
  near(coef(short)["x"] - coef(full)["x"], coef(aux)["x"] * coef(full)["z"])
  near(summary(partial)$coefficients[1L, 2L] * sqrt(3), se)
  c(a = a, c = c, bshort = unname(coef(short)["x"]),
    bx = unname(coef(full)["x"]), bz = unname(coef(full)["z"]),
    aux = unname(coef(aux)["x"]), sse = deviance(full), se = se)
}

b0 <- case_b(1, 1)
near(b0, c(1, 1, 2.5, 2, 1, 0.5, 4, 1))
near(case_b(0, -1)["bshort"], 2)
near(case_b(-1, 0)["bshort"], 2)
# With the independent part of x removed, the adjustment is not identifiable.
x_collinear <- 2 * z
stopifnot(lm(v ~ x_collinear + z)$rank == 2L)
near(resid(lm(x_collinear ~ z)), rep(0, 4))
b <- rbind(b0, t(replicate(n_random, {
  case_b(round(runif(1, -2, 2), 2), round(runif(1, -2, 2), 2))
})))

# D. Rows are ordered A1B1, A1B2, A2B1, A2B2, with r observations per cell.
case_d <- function(r, y) {
  stopifnot(r %in% 2:4, length(y) == 4L * r)
  A <- factor(rep(1:2, each = 2L * r))
  B <- factor(rep(1:2, each = r, times = 2L))
  full <- lm(y ~ A * B)
  add <- lm(y ~ A + B)
  tab <- anova(full)
  near(tab[["Df"]], c(1, 1, 1, 4 * (r - 1)))
  ss <- tab[["Sum Sq"]]
  tss <- deviance(lm(y ~ 1))
  near(sum(ss), tss)
  near(deviance(add) - deviance(full), ss[3L])
  near(deviance(lm(y ~ B)) - deviance(add), ss[1L])
  near(deviance(lm(y ~ A)) - deviance(add), ss[2L])
  c(r = r, setNames(c(y, rep(NA_real_, 16L - length(y))), paste0("y", 1:16)),
    SSA = ss[1L], SSB = ss[2L], SSAB = ss[3L], SSE = ss[4L], TSS = tss)
}

d0 <- case_d(2, c(1, 3, 3, 5, 3, 5, 9, 11))
near(d0[18:22], c(32, 32, 8, 8, 80))
near(case_d(2, c(1, 3, 3, 5, 3, 5, 5, 7))["SSAB"], 0)
one <- data.frame(y = c(2, 4, 4, 10), A = factor(c(1, 1, 2, 2)),
                  B = factor(c(1, 2, 1, 2)))
stopifnot(df.residual(lm(y ~ A * B, data = one)) == 0L)
d <- rbind(d0, do.call(rbind, lapply(seq_len(n_random), function(i) {
  r <- 2L + (i - 1L) %% 3L
  case_d(r, round(runif(4L * r, 0, 12), 2))
})))

# Publish the CSVs only after all reference and structural checks pass.
for (name in c("a", "b", "d")) {
  rows <- switch(name, a = a, b = b, d = d)
  stopifnot(nrow(rows) == 1L + n_random)
  if (name != "d") stopifnot(all(is.finite(rows)))
  path <- file.path(out, paste0(name, ".csv"))
  write.csv(rows, file = path, quote = FALSE, row.names = FALSE, na = "NA")
  cat(sprintf("%s.csv: 1 fixed + %d randomized cases\n", name, n_random))
}
