"""Pictures for the levels for friends in, game textures out: python3 prep.py <packages folder> <photos folder> <out folder> <models folder> <job>...
The method is the one of dev/art/ice/prep.py. Jobs: moonback duskmane."""
import sys, os, importlib.util
spec = importlib.util.spec_from_file_location('ice', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
ice.FISH['moonback'] = ([(90,121,214),(110,125,210),(130,127,207),(162,124,214),(206,115,229),(250,105,241),(300,97,252),(350,92,259),(400,90,263),(450,92,261),(500,101,253),(537,111,242),(575,125,228),(600,134,212),(619,145,198),(628,153,188),(634,162,180)], .64)
ice.FISH['duskmane'] = ([(85,163,207),(110,166,209),(150,164,210),(170,158,217),(200,150,230),(240,139,246),(280,127,256),(320,118,264),(360,113,268),(400,112,268),(440,118,267),(480,127,262),(520,136,256),(560,145,248),(590,156,238),(610,167,227),(622,177,214),(629,187,203)], .62)
if __name__ == '__main__':
    for j in ice.JOBS: ice.fish(j)
