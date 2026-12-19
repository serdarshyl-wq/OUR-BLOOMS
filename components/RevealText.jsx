import { Fragment } from "react";

/*
  Yazıyı harflere böler (scroll'a bağlı soldan sağa reveal için). Boşluklar düz metin kalır:
  satır kırılımı ve görünüm bölünmemiş metinle aynıdır.
  charClassName: her harfin sınıfı (hareket bileşeni harfleri bununla bulur).
*/
export default function RevealText({ text, charClassName }) {
  return text.split(" ").map((word, wordIndex) => (
    <Fragment key={wordIndex}>
      {wordIndex > 0 && " "}
      {[...word].map((char, charIndex) => (
        <span key={charIndex} className={charClassName}>
          {char}
        </span>
      ))}
    </Fragment>
  ));
}
