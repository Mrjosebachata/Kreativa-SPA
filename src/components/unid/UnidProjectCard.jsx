
export default function UnidProjectCard({ project, onOpen }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(project)}
      className="group block w-full min-w-0 overflow-hidden rounded-[1.35rem] border border-[#E7E1D9] bg-white text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#F0D36B] hover:shadow-[0_12px_40px_rgba(3,0,46,0.14)] focus:outline-none focus:ring-2 focus:ring-[#FFC514]"
      aria-label={`Ver proyecto ${project.title}`}
    >
      <div className="relative overflow-hidden bg-slate-100">
        <img
          src={project.image}
          alt={project.title}
          loading="lazy"
          className="unid-project-image block h-auto max-h-[30rem] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#03002E]/80 via-[#03002E]/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100" />
        <span className="absolute inset-x-3 bottom-3 text-left text-xs font-semibold text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
          Ver proyecto →
        </span>
      </div>

      <div className="p-4">
        <h3 className="line-clamp-2 break-words text-base font-semibold leading-snug text-[#03002E]">
          {project.title}
        </h3>

        <div className="mt-3">
          <span className="truncate text-sm text-[#6E6A78]">{project.author}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="break-words rounded-full bg-[#F0EFF7] px-3 py-1.5 text-xs text-[#403D5D]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </button>
  );
}
