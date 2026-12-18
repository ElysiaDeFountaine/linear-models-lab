args <- commandArgs(trailingOnly=TRUE)
dir.create(args[1],recursive=TRUE,showWarnings=FALSE)
set.seed(714)
rhos <- c(.96,.99,-.98,0,runif(12,-.98,.99))
lams <- c(.18,0,.5,1,3,runif(5,0,1.2))
result <- list()
for(rho in rhos){
  t <- 2*pi*(0:11)/12
  make <- function(t,d){
    a <- sqrt(2)*cos(t)
    z <- sqrt(2)*sin(t)
    b <- a*rho+sqrt(1-rho^2)*z
    cbind(a,b,y=4+a+b+d*z+cos(3*t)/sqrt(2))
  }
  train <- make(t,.45)
  test <- make(t+pi/24,-.1)
  X <- train[,1:2]
  y <- train[,3]-mean(train[,3])
  ols <- qr.solve(X,y)
  for(lambda in lams){
    ridge <- qr.solve(rbind(X,sqrt(lambda*12)*diag(2)),c(y,0,0))
    b <- c(0,0)
    for(k in 1:5000){
      last <- b
      for(j in 1:2){
        u <- mean(X[,j]*(y-X[,3-j]*b[3-j]))
        b[j] <- sign(u)*max(abs(u)-lambda,0)
      }
      if(max(abs(b-last))<1e-13) break
    }
    stopifnot(k<5000)
    loss <- function(b) mean((test[,3]-mean(train[,3])-test[,1:2]%*%b)^2)
    result[[length(result)+1]] <- c(rho,lambda,ols,ridge,b,loss(ols),loss(ridge),loss(b))
  }
}
write.csv(do.call(rbind,result),file.path(args[1],"ridge.csv"),row.names=FALSE)
