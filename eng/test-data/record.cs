// Records what the published .NET packages do, as test data for the packages here. Run `pnpm test-data:recorded`. It has
// only what the shared cases in test-data/indelvi-dotnet leave out.
#:package Indelvi.Elements.Observations@0.7.0
#:property PublishAot=false

using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Json.Serialization.Metadata;
using Axiotypic;
using Axiotypic.Globalization;
using Indelvi.Elements;
using Indelvi.Observations;
using Indelvi.Speech;

const string Source = "Indelvi.Elements.Observations 0.7.0";
const string Folder = "test-data/recorded";
const ulong First = LanguageIds.MinIdValue;
const ulong Last = LanguageIds.MaxIdValue;

var readable = new JsonSerializerOptions { Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping };

WriteFile("elements.json", new()
{
    ["wordMeanings"] = WordMeanings(),
    ["words"] = Words(),
    ["sentenceMeanings"] = SentenceMeanings(),
    ["sentences"] = Sentences(),
    ["checklistItems"] = ChecklistItems(),
    ["languages"] = Languages(),
    ["hashes"] = Hashes(),
});
WriteFile("observations.json", new() { ["cases"] = Observations() });

// Many symbols look like another character, so this file escapes them.
WriteFile(
    "speech-sounds.json",
    new() { ["accentedLetters"] = AccentedLetters(), ["texts"] = SpeechTexts() },
    JsonSerializerOptions.Default);

// The identifier, or null where .NET refuses the input.
static ulong? Try(Func<ulong> derive)
{
    try
    {
        return derive();
    }
    catch (Exception e) when (e is ArgumentException or FormatException)
    {
        return null;
    }
}

static IEnumerable<object> WordMeanings()
{
    (string Label, string PartOfSpeech, string? TreebankTag)[] inputs =
    [
        ("run", "verb", null), ("runVERB", "", null), ("run", "VERB", ""), ("run", "", ""), ("\U0001f600", "SYM", null),
        ("run", "V\u00c9RB", null), ("run", "VERB", "V\u00c9"),
    ];
    return inputs.Select(x => new
    {
        label = x.Label,
        partOfSpeech = x.PartOfSpeech,
        treebankTag = x.TreebankTag,
        id = Try(() => WordMeaningId.FromWordMeaning(
            x.Label, (AsciiString)x.PartOfSpeech, x.TreebankTag is { } tag ? (AsciiString)tag : null).ToUInt64()),
    });
}

static IEnumerable<object> Words()
{
    (ulong Meaning, string Word, string Language)[] inputs =
    [
        (First, "\u0939\u093f\u0928\u094d\u0926\u0940", "hi"), (First, "\u0e17\u0e35\u0e48", "th"), (First, "cats", "en"),
        (First, "cat", "sen"), (First, " run", "en"), (First, "{{ child_subject_given_name }}", "en-US"), (First, "run", ""),
        (First - 1, "run", "en"), (Last + 1, "run", "en"), (0, "run", "en"),
    ];
    return inputs.Select(x => new
    {
        meaning = x.Meaning,
        word = x.Word,
        language = x.Language,
        id = Try(() => WordId.FromWord(new WordMeaningId(x.Meaning), x.Word, LanguageTag.FromString(x.Language)).ToUInt64()),
    });
}

static IEnumerable<object> SentenceMeanings()
{
    // UTF-8 can't hold half of a surrogate pair. JSON can't either, so a test here covers the same rule.
    if (SentenceMeaningId.FromDefinition("a\ud800\ud800") != SentenceMeaningId.FromDefinition("a\ufffd\ufffd"))
    {
        throw new InvalidOperationException("Half of a surrogate pair no longer counts as U+FFFD.");
    }

    // Each character that some rule for white space includes, alone and then before a letter. The shared cases have some
    // of them alone.
    var spaces = "\t\n\v\f\r\u001f\u1680\u2000\u200a\u2029\u202f\u205f\u2060";
    var sharedSpaces = "\u001c \u0085\u00a0\u180e\u200b\u2028\u3000\ufeff";
    string[] inputs = [.. spaces.Select(c => c.ToString()), .. (spaces + sharedSpaces).Select(c => $"{c}a")];
    return inputs.Select(x => new { definition = x, id = Try(() => SentenceMeaningId.FromDefinition(x).ToUInt64()) });
}

static IEnumerable<object> Sentences()
{
    (ulong Meaning, string Language, string Sentence)[] inputs =
    [
        (First, "", "Run."), (First, "en_GB", "Run."), (First - 1, "en", "Run."), (Last + 1, "en", "Run."),
    ];
    return inputs.Select(x => new
    {
        meaning = x.Meaning,
        language = x.Language,
        sentence = x.Sentence,
        id = Try(() => SentenceId.FromSentence(
            new SentenceMeaningId(x.Meaning), LanguageTag.FromString(x.Language), x.Sentence).ToUInt64()),
    });
}

// The hash has a different calculation for each range of lengths, so this covers them all, with every remainder.
static IEnumerable<object> ChecklistItems()
{
    var random = new Random(1);
    int[] lengths = [.. Enumerable.Range(1, 330), 1023, 1024, 1025, 1088, 1089, 2047, 2048, 2049, 2112, 5000];
    return lengths
        .Select(length => random.GetString("abcdefghijklmnopqrstuvwxyz0123456789_\u00e9\u3042", length))
        .Select(x => new { reference = x, id = Try(() => ChecklistItemId.FromReference(x).ToUInt64()) });
}

// The word "run" in each language.
static IEnumerable<object> Languages()
{
    string[] inputs =
    [
        "en", "EN", "en-GB", "en-gb", "zh-Hant-TW", "ZH-hANT-tw", "de-CH-1996", "de-ch-1996", "en-CA-x-ca", "en-ca-X-CA",
        "az-Latn-x-latn", "x-private", "X-Private", "x-ab-cd-abcd", "en-a-bb-cc-dddd", "en-GB-oed", "EN-gb-OED", "i-klingon",
        "I-KLINGON", "i-unknown", "sgn-BE-FR", "sgn-be-fr", "zh-min-nan", "art-lojban", "und", "root", "e", "en-", "-en",
        "en--GB", "en_GB", " en", "en ", "\u00e9n", "en-abcdefghi", "abcdefgh-abcdefgh-abcdefgh-abcdefgh",
        "en-abcdefgh-ijklmnop-qrstuvwx-abcde", "en-abcdefgh-ijklmnop-qrstuvwx-abcdef",
    ];

    var random = new Random(1);
    string[] parts =
        ["en", "zh", "sgn", "EN", "gb", "419", "Latn", "HANT", "1996", "1abc", "rozaj", "abcdefgh", "a", "u", "co", "x", "X", "i", "7", "abc"];
    var generated = Enumerable.Range(0, 600).Select(_ => string.Join('-', random.GetItems(parts, random.Next(1, 7)))).Distinct();

    return inputs.Concat(generated).Select(x => new
    {
        language = x,
        id = Try(() => WordId.FromWord(new WordMeaningId(First), "run", LanguageTag.FromString(x)).ToUInt64()),
    });
}

// The last step that derives an identifier, which scales a hash to the range. The packages don't expose it, so this
// repeats it. The first eight hashes give another identifier with exact arithmetic, and the rest are close to that.
static IEnumerable<object> Hashes()
{
    ulong[] hashes =
    [
        17447527351009039782UL, 7030785182729960382UL, 11117158758495233049UL, 1591160175232404790UL,
        13422045164228003434UL, 6806186079514050463UL, 4133955324465297040UL, 16155167308260993176UL,
        1910922775848363455UL, 3420229093964931445UL, 2114559410932672893UL, 8363074146330642826UL,
        0, 1, ulong.MaxValue - 1, ulong.MaxValue,
    ];
    return hashes.Select(x => new
    {
        hash = $"{x}",
        id = First + (ulong)(x / (decimal)ulong.MaxValue * (Last - First)),
    });
}

static IEnumerable<object> Observations()
{
    const string word = "100000000001";
    var options = LanguageObservationShapes.CreateJsonOptions(new DefaultJsonTypeInfoResolver());

    foreach (var (name, json) in Inputs())
    {
        string? writes = null;
        try
        {
            writes = JsonSerializer.Deserialize<Observation>(json, options) is { } observation
                ? JsonSerializer.Serialize(observation, options)
                : null;
        }
        catch (JsonException)
        {
        }

        yield return writes is null ? new { name, json, rejected = true }
            : writes == json ? new { name, json }
            : new { name, json, writes };
    }

    static string Compact(
        int type, string value, string? parameter = null, string id = "1", string time = "946684800000",
        string? recorded = null, string measure = word)
    {
        return $$"""{"d":{{type}},"i":{{id}},"t":{{time}},{{(recorded is null ? "" : $"\"r\":{recorded},")}}"m":{{measure}},"""
            + $$"""{{(parameter is null ? "" : $"\"p\":{parameter},")}}"v":{{value}}}""";
    }

    static IEnumerable<(string Name, string Json)> Inputs()
    {
        foreach (var v in (string[])["\"01\"", "\" 1\"", "[]"])
        {
            yield return ($"binary: {v}", Compact(101, v));
        }

        foreach (var v in (string[])["266", "10.0", "1e1", "10.5", "true"])
        {
            yield return ($"behavior frequency: {v}", Compact(1001, v));
            yield return ($"speech clarity: {v}", Compact(3001, v));
            yield return ($"completeness: {v}", Compact(4001, v));
        }

        foreach (var v in (string[])["18446744073709551616", "-0", "1.0", "1e3", "1e999", "true"])
        {
            yield return ($"count: {v}", Compact(2001, v));
        }

        foreach (var v in (string[])["0.30000000000000004", "0.12345678901234567", "0.1234567890123456789", "999999999999.9999999999999999",
            "1e12", "1e11", "1E3", "1e-7", "1.5e-7", "1e-28", "1e-30", "5e-324", "1e-400", "1e999", "-0", "-1e-30", "true"])
        {
            yield return ($"amount: {v}", Compact(2010, v));
        }

        foreach (var p in (string[])["1.5", "100000000001.0", "{}"])
        {
            yield return ($"word: {p}", Compact(112, "\"1\"", p));
            yield return ($"sentence: {p}", Compact(113, "\"1\"", p));
            yield return ($"checklist item: {p}", Compact(114, "\"1\"", p));
            yield return ($"measure: {p}", Compact(101, "\"1\"", measure: p));
        }

        foreach (var i in (string[])["-1", "1.0", "1.5", "null"])
        {
            yield return ($"identifier: {i}", Compact(101, "\"1\"", id: i));
        }

        foreach (var t in (string[])["946684800000.0", "1e12", "\"946684800000\""])
        {
            yield return ($"time: {t}", Compact(101, "\"1\"", time: t));
        }

        foreach (var r in (string[])["946684740000", "946684739999", "253402300799999", "253402300800000", "0", "-1", "-62135596800001",
            "946684800000.5", "\"946684800000\"", "true"])
        {
            yield return ($"recorded: {r}", Compact(101, "\"1\"", recorded: r));
        }

        foreach (var d in (string[])["0", "100", "115", "2011", "-101", "101.0"])
        {
            yield return ($"type: {d}", Compact(101, "\"1\"").Replace("\"d\":101", $"\"d\":{d}", StringComparison.Ordinal));
        }

        yield return ("measure: text", Compact(101, "\"1\"", measure: "\"100000000001\""));
        yield return ("measure: null", Compact(101, "\"1\"", measure: "null"));
        yield return ("null", "null");
        yield return ("text", "\"observation\"");
        yield return ("a number", "1");
    }
}

// Every character that .NET reads as a letter and its accent. It refuses the rest of the basic plane, except the symbols
// in the shared cases.
static IEnumerable<object> AccentedLetters()
{
    return Enumerable.Range(0, char.MaxValue + 1)
        .Select(c => ReadSpeechSound(((char)c).ToString()))
        .Where(x => x.Sound is not null && x.Sound != x.Text)
        .Select(x => new { text = x.Text, sound = x.Sound });
}

// Combinations of characters that .NET has to split or join: all the short ones, and some longer ones.
static IEnumerable<object> SpeechTexts()
{
    string[] parts = ["p", "c", "\u00e7", "\u0327", "\u0334", "\u0325", "\u00e3"];
    var pairs = parts.SelectMany(_ => parts, (a, b) => a + b).ToList();
    var triples = pairs.SelectMany(_ => parts, (a, b) => a + b);

    // Nearly all of these are valid, so that most of the longer texts are refused only for their length, if at all.
    string[] sounds =
    [
        "p", "\u00e7", "c\u0327", "c\u0334\u0327", "\u00e3", "\u00e3\u0325", "a\u0303", "\u1e4f", "t\u0361\u0283", "\u0261",
        "\u02c8", "\u02d0", " ", "\u1e09",
    ];
    var random = new Random(1);
    var longer = Enumerable.Range(0, 400).Select(_ => string.Concat(random.GetItems(sounds, random.Next(2, 9))));

    return pairs.Concat(triples).Concat(longer).Distinct()
        .Select(ReadSpeechSound)
        .Select(x => new { text = x.Text, sound = x.Sound });
}

// The sound is null where .NET refuses the text.
static (string Text, string? Sound) ReadSpeechSound(string text)
{
    return (text, SpeechSound.TryParse(text, out var sound) ? sound.ToString() : null);
}

// Writes one item a line, so that a change shows as the lines that differ.
void WriteFile(string name, Dictionary<string, IEnumerable<object>> sections, JsonSerializerOptions? options = null)
{
    var text = new StringBuilder($"{{\n  \"source\": \"{Source}\"");
    foreach (var (section, items) in sections)
    {
        _ = text.Append($",\n  \"{section}\": [\n    ")
            .AppendJoin(",\n    ", items.Select(item => JsonSerializer.Serialize(item, options ?? readable)))
            .Append("\n  ]");
    }

    File.WriteAllText(Path.Combine(Folder, name), text.Append("\n}\n").ToString());
}
