#!/usr/bin/perl
use strict;
use warnings;
use utf8;
use feature 'unicode_strings';
use autodie;

binmode STDERR, ':utf8';

# INSTRUCTIONS
open my $freqs2, '<:utf8', 'freqs2';
my @lines = grep !/^\s*(?:#|$)/, <$freqs2>;
my %g7_12;
$g7_12{substr($lines[$_],0,1)} = 7 + int($_ * 6 / @lines) for 0..$#lines;

open my $kanjidic, '-|:utf8', 'gunzip -c kanjidic.gz | iconv -f euc-jp -t utf-8';
open my $dictionary, '>:utf8', 'dictionary';
while (<$kanjidic>) {
     # Select jouyou kanji
    / G[1-8] / or next;
     # Minify
    s/ +(?:(?![GT-])[A-Za-z0-9.-]+(?=.*?[ぁ-ヺ])|$)//g;
     # Replace grade 8 (jouyou non-kyouiku) with our own grade.
    if (/ G8/) {
        s/ G8/ G$g7_12{substr($_,0,1)}/;
    }
    print $dictionary $_;
}
