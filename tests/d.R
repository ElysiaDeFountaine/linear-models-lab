args <- commandArgs(trailingOnly=TRUE)
sink(file.path(args[1],"d-ref.txt"))
options(digits=17)
set.seed(612)
for (r in 2:12) for (k in 1:20){
 A=factor(rep(1:2,each=2*r)); B=factor(rep(rep(1:2,each=r),2))
 y=rnorm(4*r,rep(runif(4,-3,3),each=r))
 if (r==2 && k==1) y=c(1,3,3,5,3,5,9,11)
 tab=anova(lm(y~A*B))
 cat(c(r,y,tab[,"Sum Sq"],sum((y-mean(y))^2),tab[1:3,"F value"],tab[1:3,"Pr(>F)"]),"\n")
}

sink()
