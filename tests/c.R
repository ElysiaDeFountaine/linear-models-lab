args <- commandArgs(trailingOnly=TRUE)
dir.create(args[1],recursive=TRUE,showWarnings=FALSE)
x <- seq(-1,1,length.out=20)
out <- list()
for(mode in c("norm","exp","het")){
  state <- 37
  u <- function(){
    state <<- (48271*state) %% 2147483647
    state/2147483647
  }
  s <- 1+4*x^2
  s <- s/sqrt(mean(s^2))
  for(i in 1:70){
    y <- sapply(1:20,function(j){
      if(mode=="exp") return(-1-log(u()))
      a <- sqrt(-2*log(u()))*cos(2*pi*u())
      if(mode=="het") a*s[j] else a
    })
    z <- anova(lm(y~1),lm(y~x+I(x^2)))
    out[[length(out)+1]] <- data.frame(mode,i,total=z$RSS[1],diff=z[2,4],loss=z$RSS[2],F=z[2,5])
  }
}
write.csv(do.call(rbind,out),file.path(args[1],"c.csv"),quote=FALSE,row.names=FALSE)
write.csv(data.frame(a=(1:10)/100,k=qf(1-(1:10)/100,2,17)),file.path(args[1],"crit.csv"),row.names=FALSE)
