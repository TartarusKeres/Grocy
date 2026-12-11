<?php

// Written by oracle/fixtures/_build/build.sh (P0-02) into the data dir of a fixture build. Not part of
// any fixture. No setting is changed: every setting keeps its default from config-dist.php.
//
// The only statement seeds PHP's Mt19937 generator on every request, so that mt_rand() and array_rand()
// are reproducible: DemoDataGeneratorService uses them for prices and chore executors, ChoresService for
// the "random" assignment type. random_bytes()/random_int()/password_hash() are not affected.
mt_srand(@SEED@);
