// Scale the dental arch to mouth width, independent of the moving lips.
float dental=mix(1.,clamp(27./mouth.w,.83,1.18),wrapAmount);
x*=dental;
r=abs(P.x*dental+.36);
