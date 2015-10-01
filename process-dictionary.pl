#!/usr/bin/perl
use strict;
use warnings;

# INSTRUCTIONS

if (@ARGV == 0 and -t STDIN) {
    print "USAGE: gunzip -c kanjidic.gz | iconv -f euc-jp -t utf-8 | perl $0 > dictionary\n";
    exit 1;
}
for (<>) {
     # Select jouyou kanji
    / G[1-8] / or next;
     # Minify
    s/ +(?:(?![GFT-])[A-Za-z0-9.-]+(?=.*?[ぁ-ヺ])|$)//g;
    print;
}
