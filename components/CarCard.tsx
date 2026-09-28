import Image from "next/image";
import Link from "next/link";
import { Camera } from "@phosphor-icons/react/ssr";
import CarArt from "./CarArt";
import SaveHeart from "./SaveHeart";
import { bodyLabel, carUrl, fmt, isSold, kms, monthly, photoAlt, photosOf, weekly, type Car } from "@/lib/cars";

type Props = { car: Car; heart?: boolean; priority?: boolean };

export default function CarCard({ car: c, heart = false, priority = false }: Props) {
  const pics = photosOf(c), sold = isSold(c);
  return (
    <article className={"card" + (sold ? " is-sold" : "")}>
      <div className="stage">
        {sold ? <span className="badge alt">Sold</span> : c.tag ? <span className={"badge" + (c.tag === "Just in" ? "" : " alt")}>{c.tag}</span> : null}
        {heart && <SaveHeart id={c.id} name={`${c.make} ${c.model}`} />}
        {pics.length ? (
          <>
            <Image src={pics[0]} alt={photoAlt(c)} fill sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 380px" priority={priority} />
            {pics.length > 1 && <span className="photo-count"><Camera weight="bold" aria-hidden />{pics.length}<span className="visually-hidden"> photos</span></span>}
          </>
        ) : (
          <CarArt body={c.body} color={c.color} uid={`card-${c.id}`} label={`Drawing of a ${(c.colorName || "").toLowerCase()} ${bodyLabel(c.body).toLowerCase()}`.replace(/\s+/g, " ")} />
        )}
      </div>
      <div className="card-body">
        <h3>
          <span className="card-meta">{c.year} · {bodyLabel(c.body)}</span>
          <Link className="card-link" href={carUrl(c)}>{`${c.make} ${c.model} ${c.trim || ""}`.trim()}</Link>
        </h3>
        <div className="specs">
          <span>{kms(c.km)}</span>
          {c.drive && <span>{c.drive}</span>}
          {c.trans && <span>{c.trans}</span>}
        </div>
        <div className="price-row">
          {sold ? (
            <><span className="price sold-text">Sold</span><span className="monthly">No longer available</span></>
          ) : (
            <><span className="price">{fmt(c.price)}</span><span className="monthly">about {fmt(weekly(monthly(c.price)))}/wk</span></>
          )}
        </div>
      </div>
    </article>
  );
}
