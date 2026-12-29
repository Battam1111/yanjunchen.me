# How long a note takes to read, in minutes, as post.read_time: on the lists, at the head of an essay and under
# "Read next". Counted before anything is rendered, from the source with its figures (the {% include figs/... %} lines)
# filled in, because a page may list a post that has not been rendered yet. Of a figure that carries its words in all three
# languages (`case page.lang`), only those of the post's own are read, and of no figure its comments. Words at 180 a
# minute; Chinese and Japanese characters at 350 a minute. A read_time in the front matter wins.
module ReadTime
  extend Liquid::StandardFilters
  extend Jekyll::Filters

  INCLUDE = /\{%-?\s*include\s+(\S+)[^%]*%\}/
  COMMENT = /\{%-?\s*comment\s*-?%\}.*?\{%-?\s*endcomment\s*-?%\}/m
  LANGUAGES = /\{%-?\s*case page\.lang\s*-?%\}(.*?)\{%-?\s*endcase\s*-?%\}/m
  LANGUAGE = /\{%-?\s*(?:when\s+")?(zh|ja|else)"?\s*-?%\}/

  def self.expand(site, text, lang)
    text.gsub(INCLUDE) do
      file = File.join(site.source, "_includes", Regexp.last_match(1))
      File.file?(file) ? expand(site, own(File.read(file, encoding: "utf-8"), lang), lang) : ""
    end
  end

  def self.own(text, lang)
    text.gsub(COMMENT, "").gsub(LANGUAGES) do
      said = Hash[*Regexp.last_match(1).split(LANGUAGE).drop(1)]
      said[lang] || said["else"].to_s
    end
  end

  def self.minutes(site, doc)
    text = strip_html(expand(site, doc.content, doc.data["lang"])).gsub(/\{%.*?%\}|\{\{.*?\}\}|^#+ |\]\([^)]*\)/m, " ")
    cjk = %w[zh ja].include?(doc.data["lang"])
    1 + (cjk ? number_of_words(text, "cjk") / 350 : number_of_words(text) / 180)
  end
end

Jekyll::Hooks.register :site, :pre_render do |site|
  site.posts.docs.each { |doc| doc.data["read_time"] ||= ReadTime.minutes(site, doc) }
end
