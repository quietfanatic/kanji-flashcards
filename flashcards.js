
'use strict';

///// State /////

var dictionary = {};  // keyed by kanji

var original_deck = "";  // Deck as first created, unshuffled
var deck = "";  // Current deck, shuffled
var correct = "";
var incorrect = "";
var old_correct = "";  // Keep these to make the user proud
 // Deck is indexed by correct.length + incorrect.length :)
var flipped = false;  // Currently not saved in localStorage.  TODO: make it be?

var show_tutorial = true;
var study_mode = false;
var deck_builder = false;
var keyboard_tutorial = 0;
var show_help = false;
 // Blank screen briefly between cards
var blackout = null;

///// Actions /////

function create_deck (study, no_save) {
    original_deck = "";
     // Search deck builder for all selected kanji
    var selected = $(".grade-select > div.use");
    for (var i = 0; i < selected.length; i++) {
        if (selected[i].textContent in dictionary)
            original_deck += selected[i].textContent;
    }
    deck = shuffle(original_deck.split("")).join("");
    correct = "";
    incorrect = "";
    old_correct = "";
    study_mode = study;
    if (!no_save) save_deck();
    draw();
}

function start_deck_builder () {
    deck_builder = true;
    $("#control-hider")[0].checked = false;
    update_display();
    if (deck_builder) {
        $(document).scrollTop(0);
    }
}
function stop_deck_builder () {
    deck_builder = false;
    update_display();
}
function toggle_help () {
    show_help = !show_help;
    update_display();
    if (show_help) {
        $("#control-hider")[0].checked = false;
        if (deck_builder) {
            $(document).scrollTop($("#help").offset().top - 80);
        }
        else {
            $(document).scrollTop(0);
        }
    }
    else {
        $(document).scrollTop(0);
    }
}

function draw () {  // As in draw a card, not as in draw a picture
    if (deck_builder) return;
    flipped = false;
    update_display();
}

function flip () {
    if (deck_builder || study_mode || flipped) return;
    flipped = true;
    if (keyboard_tutorial == 1) keyboard_tutorial = 2;
    update_display();
}

function yes () {
    if (deck_builder) return;
    if (!study_mode && !flipped) return true;
    $("#yes").blur();
    if (study_mode) {
        if (correct.length == deck.length - 1) {
            start_deck_builder();
            return false;
        }
        save_notes(deck[correct.length]);
        correct += deck[correct.length];
        save_deck();
        draw();
        return false;
    }
    save_notes(deck[correct.length + incorrect.length]);
    correct += deck[correct.length + incorrect.length];
    show_tutorial = false;
    if (keyboard_tutorial == 1) keyboard_tutorial = 2;
    save_deck();
    if (+$("#blackout-delay").val() > 0)
        blackout = true;
    draw();
    return false;  // Prevent click from cascading to flip()
}
function no () {
    if (deck_builder) return;
    $("#no").blur();
    if (study_mode) {
        if (correct.length == 0) {
            start_deck_builder();
            return false;
        }
        return undo();
    }
    if (!flipped) return true;
    save_notes(deck[correct.length + incorrect.length]);
    incorrect += deck[correct.length + incorrect.length];
    show_tutorial = false;
    if (keyboard_tutorial == 1) keyboard_tutorial = 2;
    save_deck();
    if (+$("#blackout-delay").val() > 0)
        blackout = true;
    draw();
    return false;
}

function undo () {
    if (deck_builder) return;
    var deck_i = correct.length + incorrect.length;
    if (deck_i == 0) return;
    correct = correct.replace(deck[deck_i-1], "");
    incorrect = incorrect.replace(deck[deck_i-1], "");
    save_deck();
    draw();
    return false;
}

function continue_ () {
    if (deck_builder) return;
    deck = shuffle(incorrect.split("")).join("");
    old_correct += correct;
    correct = "";
    incorrect = "";
    save_deck();
    draw();
    return false;
}

function start_over () {
    if (deck_builder) return;
    deck = shuffle(original_deck.split("")).join("");
    correct = "";
    incorrect = "";
    old_correct = "";
    save_deck();
    draw();
    return false;
}

function import_deck () {
    var text = $("#import-text").val();
    var have = {};
    for (var i = 0; i < text.length; i++) {
        if (text[i] in dictionary) {
            have[text[i]] = true;
        }
    }
    var selects = $(".grade-select > div");
    for (var i = 0; i < selects.length; i++) {
         // This feels a bit flimsy
        if ((selects[i].textContent in have) != (selects[i].className == "use")) {
            $(selects[i]).click();
        }
    }
}

function export_deck () {
    var text = "";
    var selected = $(".grade-select > div.use");
    for (var i = 0; i < selected.length; i++) {
        if (selected[i].textContent in dictionary)
            text += selected[i].textContent;
    }
    $("#import-text").val(text);
}


///// Display /////

 // For change-optimization only
var current = "";

function update_display () {
    function show_if_checked (elem, check) {
        var checks = $(check);
        for (var i = 0; i < checks.length; i++) {
            if ($(check)[i].checked) {
                $(elem).removeClass("hidden");
                return;
            }
        }
        $(elem).addClass("hidden");
    }
    var deck_i = correct.length + incorrect.length;
    if (show_help) {
        $("#help").removeClass("hidden");
        $(".show-help").text("Close help");
    }
    else {
        $("#help").addClass("hidden");
        $(".show-help").text("Show Help");
    }
    if (deck_builder) {  // Show deck builder
        $("#card, #finished, #notes-box, #links-box").addClass("hidden");
        $("#buttons, #screen-areas").addClass("hidden");
        $("#screen").addClass("hidden");
        $("#yes, #no, #screen").off("click");
        $("#status, #bottom-status").addClass("hidden");
        $("#deck-builder").removeClass("hidden");
    }
    else if (show_help) {  // Help can show together with deck builder
        $("#card, #finished, #notes-box, #links-box").addClass("hidden");
        $("#buttons, #screen-areas").addClass("hidden");
        $("#screen").addClass("hidden");
        $("#yes, #no, #screen").off("click");
        $("#status, #bottom-status").addClass("hidden");
    }
    else if (deck_i == deck.length) {  // Show finished screen
        $("#card, #deck-builder, #notes-box, #links-box, #bottom-status").addClass("hidden");
        $("#finished").removeClass("hidden");
        $("#buttons, #screen-areas").addClass("hidden");
        $("#screen").addClass("hidden");
        $("#yes, #no, #screen").off("click");
        $("#status").html("<span class=\"jp\">おつかれさまでした！</span>").removeClass("hidden");
        $("#incorrect-label").text("✕ " + incorrect.length);
        $("#incorrect").text(incorrect);
        var correct_count = "〇 " + correct.length;
        if (old_correct.length > 0) correct_count += " (" + (correct.length + old_correct.length) + ")";
        $("#correct-label").text(correct_count);
        $("#correct").text(correct);
        $("#old-correct").text(old_correct);
        if (incorrect.length == 0) {  // No sense continuing with an empty deck
            $("#continue")[0].disabled = true;
            $("#continue-label").addClass("aclickable");
        }
        else {
            $("#continue")[0].disabled = false;
            $("#continue-label").removeClass("aclickable");
        }
    }
    else if (blackout) {
        $("#finished, #deck-builder, #card, #status, #bottom-status, #links-box, #notes-box").addClass("hidden");
        setTimeout(function(){
            blackout = false;
            update_display();
        }, +$("#blackout-delay").val() * 1000);
    }
    else {  // Show card
        $("#finished, #deck-builder").addClass("hidden");
        $("#card").removeClass("hidden");
        if (deck[deck_i] != current) {
            current = deck[deck_i];
            var def = dictionary[deck[deck_i]];
            $("#kanji").html(def.kanji);
            $("#links-wwwjdic-kanji").val(def.kanji);
            $("#links-wiktionary").attr("href", "https://ja.wiktionary.org/wiki/" + def.kanji);
            $("#links-tatoeba").attr("href", "http://tatoeba.org/eng/sentences/search?query=" + def.kanji + "&from=jpn&to=eng&orphans=&sort=random");
            $("#on-yomi").html(def.onyomi);
            $("#kun-yomi").html(def.kunyomi);
            $("#nanori").html(def.nanori);
            $("#meanings").html(def.meanings);
            load_notes(def.kanji);
        }
        if (show_tutorial && !study_mode) {
            if (!flipped) {
                $("#status").text("Make a guess and tap the screen to check the answer.").removeClass("hidden");
                $("#bottom-status").addClass("hidden");
            }
            else {
                $("#status").text("Was your guess correct?  Tap a button to go to the next card.").removeClass("hidden");
                $("#bottom-status").removeClass("hidden");
            }
        }
        else if (keyboard_tutorial == 1) {
            $("#status").text("").addClass("hidden");
            $("#bottom-status").html("-- Keyboard Shortcuts --<br>Space, Enter : Flip card<br>C, Y, O : Correct<br>E, N, X : Incorrect<br>Backspace : Undo").removeClass("hidden");
        }
        else {
            $("#status, #bottom-status").text("").addClass("hidden");
        }
         // Select which fields are visible
        if (study_mode) {
            show_if_checked("#kanji-outer", "#front-kanji, #back-kanji");
            show_if_checked("#on-yomi", "#front-on-yomi, #back-on-yomi");
            show_if_checked("#kun-yomi", "#front-kun-yomi, #back-kun-yomi");
            show_if_checked("#nanori", "#front-nanori, #back-nanori");
            show_if_checked("#meanings", "#front-meanings, #back-meanings");
            show_if_checked("#notes-box", "#front-notes, #back-notes");
            show_if_checked("#links-box", "#front-links, #back-links");
            $("#buttons, #screen-areas").removeClass("hidden");
            $("#yes").off("click").click(yes).text(deck_i == deck.length - 1 ? "◻" : "▷");
            $("#no").off("click").click(no).text(deck_i == 0 ? "◻" : "◁");
            $("#screen").off("click").addClass("hidden");
        }
        else if (!flipped) {  // front
            show_if_checked("#kanji-outer", "#front-kanji");
            show_if_checked("#on-yomi", "#front-on-yomi");
            show_if_checked("#kun-yomi", "#front-kun-yomi");
            show_if_checked("#nanori", "#front-nanori");
            show_if_checked("#meanings", "#front-meanings");
            show_if_checked("#notes-box", "#front-notes");
            show_if_checked("#links-box", "#front-links");
            $("#buttons, #screen-areas").addClass("hidden");
            $("#yes, #no").off("click");
            $("#screen").off("click").click(flip).removeClass("hidden");
        }
        else {  // back
            show_if_checked("#kanji-outer", "#back-kanji");
            show_if_checked("#on-yomi", "#back-on-yomi");
            show_if_checked("#kun-yomi", "#back-kun-yomi");
            show_if_checked("#nanori", "#back-nanori");
            show_if_checked("#meanings", "#back-meanings");
            show_if_checked("#notes-box", "#back-notes");
            show_if_checked("#links-box", "#back-links");
            $("#buttons, #screen-areas").removeClass("hidden");
            $("#yes").off("click").click(yes).text("〇");
            $("#no").off("click").click(no).text("✕");
            $("#screen").off("click").addClass("hidden");
        }
    }
    if (deck_i != 0 && !study_mode) {
        var symbol = correct[correct.length-1] == deck[deck_i-1] ? "〇" : "✕";
        $("#undo").html("Undo " + symbol + " <span class=\"jp\">" + deck[deck_i-1] + "</span>")[0].disabled = false;
        $("#undo-label").removeClass("aclickable");
    }
    else {
        $("#undo").text("Can't undo")[0].disabled = true;
        $("#undo-label").addClass("aclickable");
    }
    var count_text = (deck_i < deck.length ? (deck_i + 1) : deck.length)
    count_text += " / " + deck.length;
    if (deck.length < original_deck.length)
        count_text += " (" + original_deck.length + ")";
    $("#count").text(count_text);
}


///// Web Storage /////

function save_deck () {
    if (window.localStorage) {
        localStorage.setItem("kanji-flashcards.original_deck", original_deck);
        localStorage.setItem("kanji-flashcards.deck", deck);
        localStorage.setItem("kanji-flashcards.correct", correct);
        localStorage.setItem("kanji-flashcards.incorrect", incorrect);
        localStorage.setItem("kanji-flashcards.old_correct", old_correct);
        localStorage.setItem("kanji-flashcards.study_mode", study_mode);
        $("#delete-data").removeClass("visited");
    }
}
function load_deck () {
    if (window.localStorage && window.localStorage.getItem("kanji-flashcards.original_deck")) {
         // Not bothering to validate the stored deck.
         // If you manage to mess with it, you get what you get.
        original_deck = window.localStorage.getItem("kanji-flashcards.original_deck");
        deck = window.localStorage.getItem("kanji-flashcards.deck");
        correct = window.localStorage.getItem("kanji-flashcards.correct");
        incorrect = window.localStorage.getItem("kanji-flashcards.incorrect");
        old_correct = window.localStorage.getItem("kanji-flashcards.old_correct");
        study_mode = window.localStorage.getItem("kanji-flashcards.study_mode") == "true";
         // Set up the deck builder how it was last time (more or less)
        var in_original_deck = {};
        for (var i = 0; i < original_deck.length; i++) {
            in_original_deck[original_deck[i]] = true;
        }
        var divs = $(".grade-select > div");
        for (var i = 0; i < divs.length; i++) {
            if (divs[i].textContent in in_original_deck)
                $(divs[i]).click();
        }
        $("#delete-data").removeClass("visited");
    }
    else {
        $("#use-grade-1").click();
        create_deck();
    }
}
function save_notes (kanji) {
    if (window.localStorage) {
        if ($("#notes").val().length > 0) {
            window.localStorage.setItem("kanji-flashcards.notes." + kanji, $("#notes").val());
        }
        else {
            window.localStorage.removeItem("kanji-flashcards.notes." + kanji);
        }
    }
}
function load_notes (kanji) {
    if (window.localStorage) {
        var notes = window.localStorage.getItem("kanji-flashcards.notes." + kanji);
        if (notes) $("#notes").val(notes);
        else $("#notes").val("");
    }
}
function delete_data () {
    if (window.localStorage) {
        var keys = [];
        for (var i = 0; i < window.localStorage.length; i++) {
            if (window.localStorage.key(i).match(/^kanji-flashcards./)) {
                keys.push(window.localStorage.key(i));
            }
        }
        for (var i = 0; i < keys.length; i++) {
            window.localStorage.removeItem(keys[i]);
        }
        $("#delete-data").addClass("visited");
    }
}

function save_settings () {
    if (window.localStorage) {
        var front = "";
        if ($("#front-kanji")[0].checked) front += " kanji";
        if ($("#front-on-yomi")[0].checked) front += " on-yomi";
        if ($("#front-kun-yomi")[0].checked) front += " kun-yomi";
        if ($("#front-nanori")[0].checked) front += " nanori";
        if ($("#front-meanings")[0].checked) front += " meanings";
        if ($("#front-notes")[0].checked) front += " notes";
        if ($("#front-links")[0].checked) front += " links";
        localStorage.setItem("kanji-flashcards.show-front", front);
        var back = "";
        if ($("#back-kanji")[0].checked) back += " kanji";
        if ($("#back-on-yomi")[0].checked) back += " on-yomi";
        if ($("#back-kun-yomi")[0].checked) back += " kun-yomi";
        if ($("#back-nanori")[0].checked) back += " nanori";
        if ($("#back-meanings")[0].checked) back += " meanings";
        if ($("#back-notes")[0].checked) back += " notes";
        if ($("#back-links")[0].checked) back += " links";
        localStorage.setItem("kanji-flashcards.show-back", back);
        var delay = $("#blackout-delay").val();
        localStorage.setItem("kanji-flashcards.blackout-delay", delay);
        var theme = $("#theme-select").val();
        localStorage.setItem("kanji-flashcards.theme", theme);
        var font = $("#font-select").val();
        localStorage.setItem("kanji-flashcards.font", font);
        localStorage.removeItem("kanji-flashcards.actions");
    }
}
function load_settings () {
    if (window.localStorage) {
        var front = localStorage.getItem("kanji-flashcards.show-front");
        if (front) {
            $("#front-kanji")[0].checked = !!front.match(/\bkanji\b/);
            $("#front-on-yomi")[0].checked = !!front.match(/\bon-yomi\b/);
            $("#front-kun-yomi")[0].checked = !!front.match(/\bkun-yomi\b/);
            $("#front-nanori")[0].checked = !!front.match(/\bnanori\b/);
            $("#front-meanings")[0].checked = !!front.match(/\bmeanings\b/);
            $("#front-notes")[0].checked = !!front.match(/\bnotes\b/);
            $("#front-links")[0].checked = !!front.match(/\blinks\b/);
        }
        var back = localStorage.getItem("kanji-flashcards.show-back");
        if (back) {
            $("#back-kanji")[0].checked = !!back.match(/\bkanji\b/);
            $("#back-on-yomi")[0].checked = !!back.match(/\bon-yomi\b/);
            $("#back-kun-yomi")[0].checked = !!back.match(/\bkun-yomi\b/);
            $("#back-nanori")[0].checked = !!back.match(/\bnanori\b/);
            $("#back-meanings")[0].checked = !!back.match(/\bmeanings\b/);
            $("#back-notes")[0].checked = !!back.match(/\bnotes\b/);
            $("#back-links")[0].checked = !!back.match(/\blinks\b/);
        }
        var delay = localStorage.getItem("kanji-flashcards.blackout-delay");
        if (delay != null && delay > 0 && delay < 2.0) {
            $("#blackout-delay").val(delay);
        }
        var theme = localStorage.getItem("kanji-flashcards.theme");
        if (theme && valid_theme(theme)) {
            $("#theme-select").val(theme);
        }
        var font = localStorage.getItem("kanji-flashcards.font")
        if (font && valid_font(font)) {
            $("#font-select").val(font);
        }
    }
}


///// Style /////

function valid_theme (theme) {
    return theme.match(/^(?:paper|deepforest)$/);
}
function valid_font (font) {
    return font.match(/^(?:gothic|mincho)$/);
}

function update_style () {
    var theme = $("#theme-select").val();
    if (!valid_theme(theme))
        theme = "paper";
    var font = $("#font-select").val();
    if (!valid_font(font))
        font = "gothic";
    $("body").attr("class", "theme-" + theme + " font-" + font);
}


///// Init /////

$(document).ready(function(){
    load_settings();
    update_style();
    $("#status").text("Loading dictionary...");
    $.ajax({
        url: "dictionary",
        mimeType: "text/plain; charset=UTF-8",
        dataType: "text",
        success: initialize,
        error: function (jqXHR, stat, mess) {
            $("#status").text("Failed to load dictionary: " + stat + "; " + mess);
        }
    });
});

function initialize (data) {
     // Load dictionary
    $("#status").text("Initializing dictionary...");
    var matches = data.match(/..*/g);
    for (var i = 0; i < matches.length; i++) {
        var line = matches[i];
        if (line[0] == '#') continue;
        var pre_names_m = line.match(/(?:(?! T1).)*/);
        var names_m = line.match(/ T[^{]*/);
        var grade_m = line.match(/\bG[0-9]+\b/);

        var onyomi = span_join(line.match(/-?[ァ-ヺ][.ァ-ヺ]*-?/g), " ");
        var kunyomi = pre_names_m[0].match(/-?[ぁ-ゖ][.ぁ-ゖ]*-?/g);
        if (kunyomi != null) {
            for (var j = 0; j < kunyomi.length; j++) {
                kunyomi[j] = kunyomi[j].replace(/\.(.*)$/, "<span class=\"okurigana\">.$1</span>");
            }
        }
        kunyomi = span_join(kunyomi, " ");

        var nanori = names_m == null ? null : names_m[0].match(/-?[ぁ-ゖ][.ぁ-ゖ]*-?/g);
        nanori = span_join(nanori, " ");
        if (nanori != "") nanori = "(" + nanori + ")";

        var meanings = line.match(/\{[^}]+\}/g);
        if (meanings != null) {
            for (var j = 0; j < meanings.length; j++) {
                meanings[j] = meanings[j].slice(1, -1);
            }
        }
        meanings = span_join(meanings, "; ");
        var grade = grade_m == null ? 0 : parseInt(grade_m[0].slice(1));

        dictionary[line[0]] = {
            kanji: line[0],
            grade: grade,
            onyomi: onyomi,
            kunyomi: kunyomi,
            nanori: nanori,
            meanings: meanings,
        };
    }
    for (var k in hiragana) {
        dictionary[k] = {
            kanji: k,
            grade: -2,  // whataver, not actually used
            onyomi: "",
            kunyomi: "",
            nanori: "",
            meanings: hiragana[k],
        };
    }
    for (var k in katakana) {
        dictionary[k] = {
            kanji: k,
            grade: -1,
            onyomi: "",
            kunyomi: "",
            nanori: "",
            meanings: katakana[k],
        };
    }
     // Create deck builder
    var template = $("#grades").html();
    var builder = "";
     // grades
    for (var i = 1; i <= 12; i++) {
        var individual = "";
        var count = 0;
        for (var k in dictionary) {
            if (dictionary[k].grade == i) {
                individual += "<div>" + k + "</div>";
                count += 1;
            }
        }
        builder += template.replace(/Grade #/, (i <= 6 ? "Kyouiku " : "Jouyou ") + i).replace(/#/g, i)
                           .replace("0 / 0", "0 / " + count).replace("仮", individual);
    }
    $("#grades").html(builder);
    function disable_create_if_empty () {
        var checks = $(".use-grade");
        for (var i = 0; i < checks.length; i++) {
            if (checks[i].checked) {
                $("#deck-create")[0].disabled = false;
                $("#deck-create-label").removeClass("aclickable");
                $("#deck-study")[0].disabled = false;
                $("#deck-study-label").removeClass("aclickable");
                return;
            }
        }
        $("#deck-create")[0].disabled = true;
        $("#deck-create-label").addClass("aclickable");
        $("#deck-study")[0].disabled = true;
        $("#deck-study-label").addClass("aclickable");
    }
    $(".grade-select > div").click(function (event) {
        var self = event.currentTarget;
        var parent = self.parentNode;
        if ($(self).hasClass("use")) {
            $(self).removeClass("use");
        }
        else {
            $(self).addClass("use");
        }
        var grade = parent.id.match(/^grade-(.*)-select$/)[1];
        var num = 0;
        var den = 0;
        for (var i = 0; i < parent.childNodes.length; i++) {
            den += 1;
            if (parent.childNodes[i].className == "use") {
                num += 1;
            }
        }
        $("#grade-" + grade + "-count").text(num + " / " + den);
        $("#use-grade-" + grade)[0].checked = (num > 0);
        disable_create_if_empty();
    });
    $(".use-grade").change(function (event) {
        var self = event.currentTarget;
        var grade = self.id.match(/^use-grade-(.*)$/)[1];
        var individuals = $("#grade-" + grade + "-select > div");
        if (self.checked) {
            $("#grade-" + grade + "-count").text(individuals.length + " / " + individuals.length);
            individuals.attr("class", "use");
        }
        else {
            $("#grade-" + grade + "-count").text("0 / " + individuals.length);
            individuals.attr("class", "");
        }
        disable_create_if_empty();
    });
    $("#new")[0].disabled = false;
     // Don't set up event handlers on screen regions yet.
     // Wire up everything in the settings
    $(".show-help").click(toggle_help);
    $("#deck-builder").click(function(event){ event.stopPropagation(); });
    $("#new").click(start_deck_builder);
    $("#undo").click(undo);
    $("#continue").click(continue_);
    $("#start-over").click(start_over);
    $("#finished-new").click(start_deck_builder);
    $("#settings-show input").change(function(){ save_settings(); update_display(); });
    $("#blackout-delat").change(function(){ save_settings(); });
    $("#settings-style select").change(function(){ save_settings(); update_style(); });
    $("#deck-create").click(function(){
        stop_deck_builder();
        create_deck();
    });
    $("#deck-study").click(function(){
        stop_deck_builder();
        create_deck(true);
    });
    $("#deck-cancel").click(stop_deck_builder);
    $("#import").click(import_deck);
    $("#export").click(export_deck);
    $("#delete-data").click(delete_data);
    $(document).keydown(function(e){
        var used = true;
        if (e.which == 13 || e.which == 32) {
            flip();
        }
        else if (e.which == 67 || e.which == 89 || e.which == 79) {
            yes();
        }
        else if (e.which == 69 || e.which == 78 || e.which == 88) {
            no();
        }
        else if (e.which == 8) {
            undo();
        }
        else used = false;
        if (keyboard_tutorial == 0 && !show_tutorial) {
            keyboard_tutorial = 1;
            update_display();
        }
        if (used) e.preventDefault();
    });
     // Don't react to keypresses while typing other places
    $("#notes, #deck-builder").keydown(function(event){ event.stopPropagation(); });
    load_deck();
    $("#status").text("Everything's ready.").addClass("hidden");
    draw();
}


///// Utilities /////

//+ Jonas Raoni Soares Silva
//@ http://jsfromhell.com/array/shuffle [v1.0]
function shuffle(o){ //v1.0
    for(var j, x, i = o.length; i; j = Math.floor(Math.random() * i), x = o[--i], o[i] = o[j], o[j] = x);
    return o;
};

function span_join (list, sep) {
    if (list == null) return "";
    else return "<span>" + list.join("</span>" + sep + "<span>") + "</span>";
}

///// Not worth putting in a separate file /////

var hiragana = {"あ":"a","い":"i","う":"u","え":"e","お":"o","か":"ka","き":"ki","く":"ku","け":"ke","こ":"ko","さ":"sa","し":"si","す":"su","せ":"se","そ":"so","た":"ta","ち":"chi","つ":"tsu","て":"te","と":"to","な":"na","に":"ni","ぬ":"nu","ね":"ne","の":"no","は":"ha","ひ":"hi","ふ":"fu","へ":"he","ほ":"ho","ま":"ma","み":"mi","む":"mu","め":"me","も":"mo","や":"ya","ゆ":"yu","よ":"yo","ら":"ra","り":"ri","る":"ru","れ":"re","ろ":"ro","わ":"wa","を":"wo","ん":"n"};
var katakana = {"ア":"a","イ":"i","ウ":"u","エ":"e","オ":"o","カ":"ka","キ":"ki","ク":"ku","ケ":"ke","コ":"ko","サ":"sa","シ":"si","ス":"su","セ":"se","ソ":"so","タ":"ta","チ":"chi","ツ":"tsu","テ":"te","ト":"to","ナ":"na","ニ":"ni","ヌ":"nu","ネ":"ne","ノ":"no","ハ":"ha","ヒ":"hi","フ":"fu","ヘ":"he","ホ":"ho","マ":"ma","ミ":"mi","ム":"mu","メ":"me","モ":"mo","ヤ":"ya","ユ":"yu","ヨ":"yo","ラ":"ra","リ":"ri","ル":"ru","レ":"re","ロ":"ro","ワ":"wa","ヲ":"wo","ン":"n"};

