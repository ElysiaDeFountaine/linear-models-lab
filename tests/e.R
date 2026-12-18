# Rscript --vanilla tests/e.R <output-directory>
args <- commandArgs(trailingOnly = TRUE)
stopifnot(length(args)==1L, nzchar(args[1L]))
out <- args[1L]
if (!dir.exists(out)) dir.create(out,recursive=TRUE)
options(digits=16,OutDec=".")
set.seed(71573)
base <- seq(-3.3,3.3,by=.6)
d <- c(.3,-.6,.5,-.3,-.2,.3)
y0 <- 1 + base/2 + c(d,rev(d))
stopifnot(max(abs(coef(lm(y0~base))-c(1,.5)))<1e-12)
near <- function(a,b) stopifnot(length(a)==length(b),all(abs(a-b)<1e-8*(1+abs(b))))
# For the first cases vary only the movable point. Also sample unrelated full data.
check <- function(index,x,y,intercept){
 m <- if (intercept) lm(y~1) else lm(y~x)
 n <- length(y)
 r <- rstandard(m)
 h <- hatvalues(m)
 D <- cooks.distance(m)
 loo <- numeric(n)
 for(i in seq_len(n)){
  m_i <- if(intercept) lm(y[-i]~1) else lm(y[-i]~x[-i])
  pred <- as.vector(model.matrix(m) %*% coef(m_i))
  near(sum((pred-fitted(m))^2)/(m$rank*sigma(m)^2), D[i])
  loo[i] <- y[i]-pred[i]
 }
 near(loo,resid(m)/(1-h))
 near(sum(h),m$rank)
 ord <- rank(r,ties.method="first")
 shift <- n*(log(2*pi)+1)
 data.frame(index=index,intercept=as.integer(intercept),point=seq_len(n),x,y,
            fit=fitted(m),e=resid(m),h,std=r,ext=rstudent(m),cook=D,loo,
            q=qnorm((ord-.5)/n),press=sum(loo^2),
            aic=AIC(m)-shift-2,bic=BIC(m)-shift-log(n))
}
points <- rbind(c(7,-4),c(7,4.5),c(0,6.5),c(1,1.8),
                c(-8,7),c(-8,-5),c(8,7),c(8,-5),
                cbind(round(runif(30,-8,8),1),round(runif(30,-5,7),1)))
cases <- lapply(seq_len(nrow(points)),function(i)list(x=c(base,points[i,1]),y=c(y0,points[i,2])))
cases <- c(cases,lapply(1:30,function(k){
 x <- rnorm(7+k%%15)
 list(x=x,y=k/10+runif(1,-2,2)*x+rnorm(length(x)))
}))
results <- do.call(rbind,lapply(seq_along(cases),function(i){
 p <- cases[[i]]
 rbind(check(i,p$x,p$y,FALSE),check(i,p$x,p$y,TRUE))
}))
stopifnot(nrow(results)==2*sum(vapply(cases,function(d)length(d$x),integer(1))),all(is.finite(as.matrix(results))))
write.csv(results,file.path(out,"e.csv"),row.names=FALSE,quote=FALSE)
cat("E:",length(cases),"data sets,",nrow(results),"case diagnostics (two models)\n")
